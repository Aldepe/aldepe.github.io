package io.github.aldepe.portfolio.infrastructure.web.post;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

import io.github.aldepe.portfolio.application.post.GetRecentPostsUseCase;
import io.github.aldepe.portfolio.domain.post.Post;
import java.net.URI;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(PostController.class)
class PostControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private GetRecentPostsUseCase recentPosts;

    @Test
    void returnsRecentPostsWithAnExcerpt() {
        given(recentPosts.getRecentPosts()).willReturn(List.of(new Post(
                URI.create("https://www.linkedin.com/feed/update/urn:li:share:1"),
                URI.create("https://www.linkedin.com/embed/feed/update/urn:li:share:1"),
                Instant.parse("2026-11-02T09:15:00Z"), "word ".repeat(100), true)));

        var response = mvc.get().uri("/api/v1/posts").exchange();

        assertThat(response).hasStatusOk();
        assertThat(response).bodyJson().extractingPath("$[0].embedUrl")
                .isEqualTo("https://www.linkedin.com/embed/feed/update/urn:li:share:1");
        assertThat(response).bodyJson().extractingPath("$[0].excerpt").asString().endsWith("...");
    }

    @Test
    void returnsAnEmptyListWhenThereAreNoPosts() {
        given(recentPosts.getRecentPosts()).willReturn(List.of());

        var response = mvc.get().uri("/api/v1/posts").exchange();

        assertThat(response).hasStatusOk();
        assertThat(response).bodyJson().isEqualTo("[]");
    }
}
