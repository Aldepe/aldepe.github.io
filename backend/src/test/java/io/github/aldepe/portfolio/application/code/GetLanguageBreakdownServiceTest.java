package io.github.aldepe.portfolio.application.code;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.aldepe.portfolio.domain.code.LanguageShare;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;

class GetLanguageBreakdownServiceTest {

    @Test
    void ignoresForksWhenAddingUpLanguages() {
        var source = new FakeCodeHostingSource()
                .with("mine", Instant.now(), false, Map.of("Java", 300L, "JavaScript", 100L))
                .with("fork", Instant.now(), true, Map.of("C", 10_000L));

        var shares = new GetLanguageBreakdownService(source, 1).getLanguageBreakdown();

        assertThat(shares).extracting(LanguageShare::language).containsExactly("Java", "JavaScript");
        assertThat(shares.get(0).percent()).isEqualTo(75.0);
    }
}
