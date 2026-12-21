package io.github.aldepe.portfolio.domain.code;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class CodeRepositoryTest {

    @Test
    void forksAndArchivedRepositoriesAreNotActiveWork() {
        assertThat(repository(false, false).isOwnActiveWork()).isTrue();
        assertThat(repository(true, false).isOwnActiveWork()).isFalse();
        assertThat(repository(false, true).isOwnActiveWork()).isFalse();
    }

    private static CodeRepository repository(boolean fork, boolean archived) {
        return new CodeRepository("demo", null, URI.create("https://github.com/a/demo"), "Java",
                0, 0, Instant.now(), null, fork, archived);
    }
}
