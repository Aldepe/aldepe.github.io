package io.github.aldepe.portfolio.infrastructure.post;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.aldepe.portfolio.domain.post.Post;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class JsonFilePostStoreTest {

    @TempDir
    Path folder;

    private final Clock clock = Clock.fixed(Instant.parse("2026-12-21T12:00:00Z"), ZoneOffset.UTC);

    @Test
    void savesOnlyPublicPostsAndReadsThemBack() throws IOException {
        Path file = folder.resolve("posts.json");
        var store = new JsonFilePostStore(file, JsonMapper.builder().build(), clock);
        Post publicPost = new Post(URI.create("https://www.linkedin.com/feed/update/urn:li:share:1"),
                URI.create("https://www.linkedin.com/embed/feed/update/urn:li:share:1"),
                Instant.parse("2026-11-02T09:15:00Z"), "Public news", true);
        Post privatePost = new Post(URI.create("https://www.linkedin.com/feed/update/urn:li:share:2"), null,
                Instant.parse("2026-11-03T09:15:00Z"), "Secret news", false);

        store.replaceAll(List.of(publicPost, privatePost));

        assertThat(Files.readString(file)).doesNotContain("Secret news").contains("2026-12-21T12:00:00Z");
        assertThat(store.publishedPosts()).containsExactly(publicPost);
    }

    @Test
    void noFileMeansNoPosts() {
        var store = new JsonFilePostStore(folder.resolve("none.json"), JsonMapper.builder().build(), clock);

        assertThat(store.publishedPosts()).isEmpty();
    }

    @Test
    void theRealPostsFileInTheRepoIsValid() {
        var store = new JsonFilePostStore(Path.of("../data/linkedin-posts.json"), JsonMapper.builder().build(), clock);

        assertThat(store.publishedPosts()).allMatch(Post::publiclyVisible);
    }
}
