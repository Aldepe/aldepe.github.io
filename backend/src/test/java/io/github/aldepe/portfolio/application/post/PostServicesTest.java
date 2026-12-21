package io.github.aldepe.portfolio.application.post;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.aldepe.portfolio.application.post.ImportPostsUseCase.ImportResult;
import io.github.aldepe.portfolio.domain.post.Post;
import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class PostServicesTest {

    private final Post oldPublic = post("old", "2025-01-01T00:00:00Z", true);
    private final Post newPublic = post("new", "2026-12-01T00:00:00Z", true);
    private final Post middlePublic = post("middle", "2026-06-01T00:00:00Z", true);
    private final Post connectionsOnly = post("private", "2026-12-10T00:00:00Z", false);

    @Test
    void recentPostsAreNewestFirstAndOnlyPublic() {
        var service = new GetRecentPostsService(
                () -> List.of(oldPublic, connectionsOnly, newPublic, middlePublic), 2);

        assertThat(service.getRecentPosts()).extracting(Post::text).containsExactly("new", "middle");
    }

    @Test
    void importKeepsOnlyPublicPosts() {
        List<Post> stored = new ArrayList<>();
        var service = new ImportPostsService(
                () -> List.of(oldPublic, connectionsOnly, newPublic), stored::addAll);

        ImportResult result = service.importPosts();

        assertThat(result).isEqualTo(new ImportResult(3, 2));
        assertThat(stored).extracting(Post::text).containsExactly("new", "old");
    }

    private static Post post(String text, String date, boolean publiclyVisible) {
        return new Post(URI.create("https://example.com/" + text), null, Instant.parse(date), text, publiclyVisible);
    }
}
