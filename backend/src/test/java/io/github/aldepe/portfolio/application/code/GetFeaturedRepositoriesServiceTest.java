package io.github.aldepe.portfolio.application.code;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.aldepe.portfolio.application.code.port.RepositoryDescriptions;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class GetFeaturedRepositoriesServiceTest {

    private static final RepositoryDescriptions NO_DESCRIPTIONS = (name, language) -> Optional.empty();

    private final FakeCodeHostingSource source = new FakeCodeHostingSource()
            .with("old-project", Instant.parse("2022-01-01T00:00:00Z"), false, Map.of())
            .with("new-project", Instant.parse("2026-12-01T00:00:00Z"), false, Map.of())
            .with("someone-elses", Instant.parse("2026-12-20T00:00:00Z"), true, Map.of());

    @Test
    void keepsTheChosenOrderAndSkipsUnknownNames() {
        var service = new GetFeaturedRepositoriesService(source, NO_DESCRIPTIONS, List.of("Old-Project", "gone", "new-project"), 5);

        assertThat(service.getFeaturedRepositories(ContentLanguage.EN)).extracting(CodeRepository::name)
                .containsExactly("old-project", "new-project");
    }

    @Test
    void withoutAChoiceShowsMostRecentOwnWork() {
        var service = new GetFeaturedRepositoriesService(source, NO_DESCRIPTIONS, List.of(), 1);

        assertThat(service.getFeaturedRepositories(ContentLanguage.EN)).extracting(CodeRepository::name)
                .containsExactly("new-project");
    }

    @Test
    void usesMyOwnDescriptionInTheAskedLanguageWhenThereIsOne() {
        RepositoryDescriptions descriptions = (name, language) -> name.equals("old-project") && language == ContentLanguage.CA
                ? Optional.of("Projecte antic")
                : Optional.empty();
        var service = new GetFeaturedRepositoriesService(source, descriptions, List.of("old-project", "new-project"), 5);

        assertThat(service.getFeaturedRepositories(ContentLanguage.CA)).extracting(CodeRepository::description)
                .containsExactly("Projecte antic", null);
    }
}
