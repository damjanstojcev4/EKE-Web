import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

export function bootstrap(jar, cwd, env, username, password) {
  const result = spawnSync("java", ["-jar", jar, "bootstrap-admin", username], {
    cwd, windowsHide: true, input: password + "\n",
    env: { ...env, SPRING_JPA_HIBERNATE_DDL_AUTO: "create" },
  });
  if (result.status !== 0) throw new Error("Disposable administrator bootstrap failed");
}

export async function changeInitialPassword(page, username, password) {
  const next = randomBytes(24).toString("hex");
  await page.locator('[name=currentPassword]').fill(password);
  await page.locator('[name=password][autocomplete=new-password]').fill(next);
  await page.locator('[name=confirm]').fill(next);
  await page.getByRole("button", {name:"Save password"}).click();
  await page.waitForURL(/\/login\//);
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(next);
  await page.getByRole("button", {name:"Sign in",exact:true}).click();
  await page.waitForURL(/\/admin\//);
}
