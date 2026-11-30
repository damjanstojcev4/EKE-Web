package com.ece.ece_website;

import com.ece.ece_website.entity.TrainingSession;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

/** Freeze both existing clock entry points without changing registration rules. */
class TrainingLifecycleTests {
 private static final ZoneId SKOPJE = ZoneId.of("Europe/Skopje");
 private TrainingSession session() {
  var session = new TrainingSession();
  session.setPublished(true);
  session.setAvailability("OPEN");
  session.setStartDate(LocalDate.parse("2026-11-30"));
  session.setEndDate(LocalDate.parse("2026-12-07"));
  return session;
 }
 private String at(TrainingSession session, String time) {
  var instant = Instant.parse(time);
  var today = instant.atZone(SKOPJE).toLocalDate();
  try (var instants = mockStatic(Instant.class, CALLS_REAL_METHODS);
       var dates = mockStatic(LocalDate.class, CALLS_REAL_METHODS)) {
   instants.when(Instant::now).thenReturn(instant);
   dates.when(() -> LocalDate.now(SKOPJE)).thenReturn(today);
   return session.getLifecycle();
  }
 }
 @Test void sameDayAndFutureTrainingStayOpenDuringRegistration() {
  var session = session();
  session.setRegistrationDeadline(Instant.parse("2026-11-30T22:59:59Z"));
  assertThat(at(session, "2026-11-29T12:00:00Z")).isEqualTo("OPEN");
  assertThat(at(session, "2026-11-30T20:32:05Z")).isEqualTo("OPEN");
  session.setEndDate(LocalDate.parse("2026-11-30"));
  assertThat(at(session, "2026-11-30T22:59:58Z")).isEqualTo("OPEN");
 }
 @Test void actualStagingRecordWasAlreadyExpiredWhenCreated() {
  var session = session();
  session.setOpensAt(Instant.parse("2026-11-30T20:30:59Z"));
  session.setRegistrationDeadline(Instant.parse("2026-11-30T20:31:48Z"));
  assertThat(at(session, "2026-11-30T20:30:58Z")).isEqualTo("UPCOMING");
  assertThat(at(session, "2026-11-30T20:30:59Z")).isEqualTo("OPEN");
  assertThat(at(session, "2026-11-30T20:31:47Z")).isEqualTo("OPEN");
  assertThat(at(session, "2026-11-30T20:31:48Z")).isEqualTo("CLOSED");
  assertThat(at(session, "2026-11-30T20:32:05.516428Z")).isEqualTo("CLOSED");
 }
 @Test void manualAvailabilityAndPublicationRemainAuthoritative() {
  var session = session();
  session.setAvailability("CLOSED");
  assertThat(at(session, "2026-11-30T12:00:00Z")).isEqualTo("CLOSED");
  session.setAvailability("UPCOMING");
  assertThat(at(session, "2026-11-30T12:00:00Z")).isEqualTo("UPCOMING");
  session.setPublished(false);
  assertThat(at(session, "2026-11-30T12:00:00Z")).isEqualTo("UNPUBLISHED");
 }
 @Test void endDateExpiresAfterSkopjeMidnightAndNotUtcMidnight() {
  var session = session();
  session.setEndDate(LocalDate.parse("2026-11-30"));
  assertThat(at(session, "2026-11-30T22:59:59Z")).isEqualTo("OPEN");
  assertThat(at(session, "2026-11-30T23:00:00Z")).isEqualTo("CLOSED");
  session.setEndDate(LocalDate.parse("2026-07-01"));
  assertThat(at(session, "2026-07-01T21:59:59Z")).isEqualTo("OPEN");
  assertThat(at(session, "2026-07-01T22:00:00Z")).isEqualTo("CLOSED");
 }
 @Test void legacyRecordsWithoutOptionalDatesRemainOpen() {
  var session = session();
  session.setStartDate(null);
  session.setEndDate(null);
  assertThat(at(session, "2026-11-30T12:00:00Z")).isEqualTo("OPEN");
 }
}
