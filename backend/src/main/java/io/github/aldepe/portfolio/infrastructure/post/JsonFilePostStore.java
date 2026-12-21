package io.github.aldepe.portfolio.infrastructure.post;

import io.github.aldepe.portfolio.application.post.port.PostSource;
import io.github.aldepe.portfolio.application.post.port.PostStore;
import io.github.aldepe.portfolio.domain.post.Post;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.SerializationFeature;

/**
 * The published posts file (data/linkedin-posts.json). The import writes it and the site reads it.
 * Only public posts ever reach this file.
 */
public class JsonFilePostStore implements PostSource, PostStore {

    private final Path file;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public JsonFilePostStore(Path file, ObjectMapper objectMapper, Clock clock) {
        this.file = file;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    @Override
    public List<Post> publishedPosts() {
        if (!Files.exists(file)) {
            return List.of();
        }
        try {
            PostsFile content = objectMapper.readValue(file.toFile(), PostsFile.class);
            return content.posts() == null ? List.of() : content.posts().stream().map(PostJson::toDomain).toList();
        } catch (JacksonException e) {
            throw new IllegalStateException("The posts file " + file + " is not valid", e);
        }
    }

    @Override
    public void replaceAll(List<Post> posts) {
        List<PostJson> publicPosts = posts.stream().filter(Post::publiclyVisible).map(PostJson::from).toList();
        try {
            Files.createDirectories(file.toAbsolutePath().getParent());
            // Pretty printed, so a new import shows as a readable diff in git.
            objectMapper.writer(SerializationFeature.INDENT_OUTPUT)
                    .writeValue(file.toFile(), new PostsFile(clock.instant(), publicPosts));
        } catch (IOException | JacksonException e) {
            throw new IllegalStateException("Could not write the posts file " + file, e);
        }
    }

    record PostsFile(Instant importedAt, List<PostJson> posts) {
    }

    record PostJson(String url, String embedUrl, Instant publishedAt, String text) {

        static PostJson from(Post post) {
            return new PostJson(post.url().toString(),
                    post.embedUrl() == null ? null : post.embedUrl().toString(),
                    post.publishedAt(), post.text());
        }

        Post toDomain() {
            return new Post(URI.create(url), embedUrl == null ? null : URI.create(embedUrl), publishedAt, text, true);
        }
    }
}
