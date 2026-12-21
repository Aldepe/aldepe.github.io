package io.github.aldepe.portfolio.domain.code;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class CodeCommitTest {

    @Test
    void titleIsTheFirstLine() {
        CodeCommit commit = new CodeCommit("demo", "feat: add login\n\nLonger explanation", null, Instant.now());

        assertThat(commit.title()).isEqualTo("feat: add login");
    }
}
