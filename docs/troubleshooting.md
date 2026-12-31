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
metrics for every HTTP call. Building it by hand would lose both.

## The packaged app cannot find the CV file

**Symptom.** Tests passed, but `java -jar` failed at startup:
`The resource path [/../data/resume.json] has been normalized to [null] which is not valid`.

**Cause.** Spring converts the text `../data/resume.json` into a `Path` through its resource
loading, which reads plain paths as classpath locations. Inside a jar, a classpath path cannot
go up with `..`. In tests the classpath is a folder, so the problem did not show up.

**Options.**
- Write the value as `file:../data/resume.json`, so Spring knows it is a file on disk.
- Bind the property as a `String` and build the `Path` by hand.
- Add a data folder property and resolve every file inside it.

**Chosen.** The `file:` prefix. It is a one line change that uses Spring's own conversion.
A comment in `application.yml` explains why it is there.

## The row of projects went back by itself

**Symptom.** After pressing a picture of the carousel while it was still turning, that project came to the
front, and then the row went back some places with nobody touching it. It did not always happen, so a test
failed now and then.

**Cause.** The row stops at a picture with CSS scroll snap, and the browser uses the place of each card for that.
The cards were also what turned, so the place to stop changed while the row moved, and the browser followed it.

**Options.**
- Stop using scroll snap, and decide by hand where the row stops when the finger lets go.
- Leave the cards still, and turn only the picture inside each one.

**Chosen.** The second one. The finger works as in any other page and there is less code to look after.
Each card has its own perspective, from the middle of the row. With one 3D space for all of them, the
pictures were blurred on phones.

## The page stopped for a second while the graphics card was busy

**Symptom.** While the intro loaded, the page did nothing for about a second, always in a different place. Moving
code around only moved the stop to another line.

**Cause.** Most orders to WebGL are left for later, but some are questions, like `getUniformLocation` or the size of
a canvas after changing it. The page waits for the answer, and the graphics card answers when it ends what it was
doing: preparing the big programs of the scene. Asking whether a program is ready was one of those questions too,
because `KHR_parallel_shader_compile` was turned on after linking and not before.

**Options.**
- Ask everything before giving it work. It cannot be done: a program answers only when it is ready.
- Ask nothing until everything has ended.
- Not need the answers.

**Chosen.** The last one where it could be done: the background gets its values in one block, that is always in the
first place, and its canvas does not change size until it is going to be seen. The scene asks at the end, with
everything ready. The extension is turned on before linking.
