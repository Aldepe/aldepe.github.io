package io.github.aldepe.portfolio.domain.post;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class PostTest {

    @Test
    void shortTextIsNotCut() {
        assertThat(post("Hello world").excerpt(50)).isEqualTo("Hello world");
    }

    @Test
    void longTextIsCutAtAWord() {
        assertThat(post("Spring Boot four is out today").excerpt(15)).isEqualTo("Spring Boot...");
    }

    private static Post post(String text) {
        return new Post(URI.create("https://example.com/p/1"), null, Instant.now(), text, true);
    }
}
