#!/usr/bin/env bash
set -euo pipefail

fail() { echo "$*" >&2; exit 1; }
[[ "$GITHUB_EVENT_NAME" == workflow_dispatch && "$GITHUB_RUN_ATTEMPT" == 1 ]] ||
  fail 'Start a fresh manual dispatch.'
[[ "$REPOSITORY_OWNER" == "$GITHUB_ACTOR" && "$REPOSITORY_OWNER" == "$TRIGGERING_ACTOR" ]] ||
  fail 'The repository owner must dispatch releases.'
case "$TARGET:$GITHUB_REF" in
  staging:refs/heads/staging|staging:refs/heads/main|production:refs/heads/main) ;;
  *) fail 'Use main for production and an allowed release branch for staging.' ;;
esac

case "$MODE" in
  deploy)
    [[ -z "$STAGING_RUN_ID" ]] || fail 'A staging run ID is only accepted for promotion.'
    sha=${SOURCE_SHA:-$GITHUB_SHA}
    ;;
  promote)
    [[ "$TARGET" == production && -z "$SOURCE_SHA" && "$STAGING_RUN_ID" =~ ^[1-9][0-9]{0,19}$ ]] ||
      fail 'Promotion requires production and a staging run ID, with source SHA blank.'
    run=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$STAGING_RUN_ID")
    [[ "$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/deploy-eke.yml" --jq '.id')" == "$(jq -r .workflow_id <<<"$run")" ]] ||
      fail 'The staging run must be from Deploy EKE.'
    jq -e --arg repository "$GITHUB_REPOSITORY" '
      .event == "workflow_dispatch" and .run_attempt == 1 and .conclusion == "success"
      and .head_repository.full_name == $repository
      and (.head_branch == "main" or .head_branch == "staging")
      and (.display_title | contains("· staging · deploy"))
    ' <<<"$run" >/dev/null || fail 'The selected run is not a successful staging dispatch.'
    gh api "repos/$GITHUB_REPOSITORY/actions/runs/$STAGING_RUN_ID/jobs" |
      jq -e '[.jobs[] | select(.name == "deploy" and .conclusion == "success")] | length == 1' >/dev/null ||
      fail 'The staging deployment job did not finish successfully.'
    # The dispatch SHA identifies the workflow. The artifact records the deployed source SHA.
    scratch=$(mktemp -d)
    trap 'rm -rf -- "$scratch"' EXIT
    gh run download "$STAGING_RUN_ID" -R "$GITHUB_REPOSITORY" --name staging-release --dir "$scratch"
    mapfile -t manifest < "$scratch/release-manifest"
    [[ ${#manifest[@]} == 5 && ${manifest[0]} == staging &&
       ${manifest[1]} =~ ^[a-f0-9]{40}$ &&
       ${manifest[2]} == "${manifest[1]}-$STAGING_RUN_ID-1" &&
       ${manifest[3]} =~ ^[a-f0-9]{40}$ && ${manifest[4]} =~ ^[a-f0-9]{64}$ ]] ||
      fail 'The staging release artifact has an invalid manifest.'
    sha=${manifest[1]}
    ;;
  *) fail 'Invalid release mode.' ;;
esac

[[ "$sha" =~ ^[a-f0-9]{40}$ && "$(git cat-file -t "$sha")" == commit ]] ||
  fail 'Supply a full source commit SHA from the release branch.'
branch=${GITHUB_REF#refs/heads/}
git fetch --no-tags origin "refs/heads/$branch"
git merge-base --is-ancestor "$sha" FETCH_HEAD || fail "The release source must be reachable from $branch."
previous=
if [[ "$TARGET" == production ]]; then
  [[ "$GITHUB_SHA" == "$(git rev-parse FETCH_HEAD)" ]] || fail 'Dispatch the current main workflow.'
  previous=$(curl -fsS --max-time 10 https://ekebitola.org/release-id.txt)
  [[ "$previous" =~ ^([a-f0-9]{40})-[0-9]+-[0-9]+$ ]] || fail 'The production release cannot be identified.'
  git merge-base --is-ancestor "${BASH_REMATCH[1]}" "$sha" ||
    fail 'The production source must include the current live release and its hotfixes.'
fi
printf 'sha=%s\nstaged_run=%s\nprevious_release=%s\n' "$sha" "$STAGING_RUN_ID" "$previous" >> "$GITHUB_OUTPUT"
