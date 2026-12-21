# Troubleshooting

Problems found while building the project, what caused them and how they were fixed.

## No `RestClient.Builder` bean in Spring Boot 4

**Symptom.** The app did not start after adding the GitHub client:
`No qualifying bean of type 'org.springframework.web.client.RestClient$Builder' available`.

**Cause.** Spring Boot 4 split its auto-configuration into smaller modules. The one that
creates `RestClient.Builder` is no longer part of the web MVC starter.

**Options.**
- Add `spring-boot-starter-restclient`, the official module.
- Build the client by hand with `RestClient.builder()`.

**Chosen.** The starter. The builder comes configured with the app's Jackson setup and records
metrics for every HTTP call, which the status panel will use later. Building it by hand would
lose both.
