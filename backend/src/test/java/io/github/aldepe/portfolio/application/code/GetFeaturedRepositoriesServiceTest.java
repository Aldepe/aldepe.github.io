package io.github.aldepe.portfolio.application.code;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class GetFeaturedRepositoriesServiceTest {

    private final FakeCodeHostingSource source = new FakeCodeHostingSource()
            .with("old-project", Instant.parse("2022-01-01T00:00:00Z"), false, Map.of())
            .with("new-project", Instant.parse("2026-12-01T00:00:00Z"), false, Map.of())
            .with("someone-elses", Instant.parse("2026-12-20T00:00:00Z"), true, Map.of());

    @Test
    void keepsTheChosenOrderAndSkipsUnknownNames() {
        var service = new GetFeaturedRepositoriesService(source, List.of("Old-Project", "gone", "new-project"), 5);

        assertThat(service.getFeaturedRepositories()).extracting(CodeRepository::name)
                .containsExactly("old-project", "new-project");
    }

    @Test
    void withoutAChoiceShowsMostRecentOwnWork() {
        var service = new GetFeaturedRepositoriesService(source, List.of(), 1);

        assertThat(service.getFeaturedRepositories()).extracting(CodeRepository::name)
                .containsExactly("new-project");
    }
}
