package io.github.aldepe.portfolio.infrastructure.web.post;

import io.github.aldepe.portfolio.domain.post.Post;
import java.time.Instant;

public record PostResponse(String url, String embedUrl, Instant publishedAt, String excerpt) {

    private static final int EXCERPT_LENGTH = 280;

    static PostResponse from(Post post) {
        return new PostResponse(post.url().toString(),
                post.embedUrl() == null ? null : post.embedUrl().toString(),
                post.publishedAt(),
                post.excerpt(EXCERPT_LENGTH));
    }
}
