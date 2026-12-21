# ADR-0005: Java 21, Spring Boot 4 and Maven

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

The backend has to show the stack I work with day to day, and it should feel familiar to anyone
in enterprise or banking teams who opens the repo.

## Options

| Option | Good | Bad |
|---|---|---|
| **Java 21 + Maven** | Current LTS used in most companies. Records, pattern matching, virtual threads. Maven is what I use at work. | Nothing relevant. |
| Java 25 + Maven | Newest LTS. | Still less common in my sector. Some libraries may lag behind. |
| Java 21 + Gradle | Faster builds, Kotlin DSL. | Less common in the teams I target. |

## Decision

Java 21, the latest Spring Boot 4 release and Maven with the Maven Wrapper, so the project builds
the same way on any machine and in CI without installing Maven.

## Consequences

- Records are used for the domain model and for API responses, which keeps the code short.
- Virtual threads can be turned on for the calls to external APIs with one property.
- Moving to Java 25 later is a version bump in `pom.xml` and in the CI workflow.
- I first planned Spring Boot 3, which is still the most common version in banking projects.
  Free support for the 3.x line has ended, so a new project on it would start out of date.
  Spring Boot 4 runs on Java 21 and brings built-in retry and concurrency limits, which this
  project needs for the external APIs.
