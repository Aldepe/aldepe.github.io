package io.github.aldepe.portfolio.application.post;

import io.github.aldepe.portfolio.application.post.port.PostSource;
import io.github.aldepe.portfolio.domain.post.Post;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

public class GetRecentPostsService implements GetRecentPostsUseCase {

    private final PostSource source;
    private final int limit;

    public GetRecentPostsService(PostSource source, int limit) {
        this.source = Objects.requireNonNull(source);
        this.limit = limit;
    }

    @Override
    public List<Post> getRecentPosts() {
        return source.publishedPosts().stream()
                .filter(Post::publiclyVisible)
                .sorted(Comparator.comparing(Post::publishedAt).reversed())
                .limit(limit)
                .toList();
    }
}
