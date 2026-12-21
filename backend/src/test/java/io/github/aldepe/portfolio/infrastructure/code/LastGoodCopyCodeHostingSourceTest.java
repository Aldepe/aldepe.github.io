package io.github.aldepe.portfolio.infrastructure.code;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.application.code.port.CodeHostingUnavailableException;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class LastGoodCopyCodeHostingSourceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    private final SwitchableSource source = new SwitchableSource();
    private final InMemoryStore store = new InMemoryStore();
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);

    @Test
    void servesTheSavedCopyWhenTheSourceFails() {
        var withCopy = new LastGoodCopyCodeHostingSource(source, store, clock);
        withCopy.publicRepositories();
        withCopy.languagesOf("demo");

        source.down = true;

        assertThat(withCopy.publicRepositories()).extracting(CodeRepository::name).containsExactly("demo");
        assertThat(withCopy.languagesOf("demo")).containsEntry("Java", 10L);
    }

    @Test
    void savesEveryGoodAnswer() {
        new LastGoodCopyCodeHostingSource(source, store, clock).publicRepositories();

        assertThat(store.saved).isPresent();
        assertThat(store.saved.get().updatedAt()).isEqualTo(NOW);
    }

    @Test
    void usesACopyLeftByAPreviousRun() {
        new LastGoodCopyCodeHostingSource(source, store, clock).publicRepositories();
        source.down = true;

        var nextRun = new LastGoodCopyCodeHostingSource(source, store, clock);

        assertThat(nextRun.publicRepositories()).hasSize(1);
    }

    @Test
    void failsWhenThereIsNoCopyYet() {
        source.down = true;
        var withoutCopy = new LastGoodCopyCodeHostingSource(source, store, clock);

        assertThatThrownBy(withoutCopy::publicRepositories).isInstanceOf(CodeHostingUnavailableException.class);
        assertThatThrownBy(() -> withoutCopy.languagesOf("demo")).isInstanceOf(CodeHostingUnavailableException.class);
    }

    private static class SwitchableSource implements CodeHostingSource {

        boolean down;

        @Override
        public List<CodeRepository> publicRepositories() {
            failIfDown();
            return List.of(new CodeRepository("demo", null, URI.create("https://github.com/me/demo"), "Java",
                    0, 0, NOW, null, false, false));
        }

        @Override
        public Map<String, Long> languagesOf(String repositoryName) {
            failIfDown();
            return Map.of("Java", 10L);
        }

        @Override
        public List<CodeCommit> recentCommits(int limit) {
            return List.of();
        }

        @Override
        public Optional<ContributionCalendar> contributionCalendar() {
            return Optional.empty();
        }

        private void failIfDown() {
            if (down) {
                throw new CodeHostingUnavailableException("down", null);
            }
        }
    }

    private static class InMemoryStore implements CodeSnapshotStore {

        Optional<CodeSnapshot> saved = Optional.empty();

        @Override
        public Optional<CodeSnapshot> load() {
            return saved;
        }

        @Override
        public void save(CodeSnapshot snapshot) {
            saved = Optional.of(snapshot);
        }
    }
}
