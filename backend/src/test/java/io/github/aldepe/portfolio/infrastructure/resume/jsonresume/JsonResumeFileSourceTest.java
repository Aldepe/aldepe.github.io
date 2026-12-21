package io.github.aldepe.portfolio.infrastructure.resume.jsonresume;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.aldepe.portfolio.application.resume.port.ResumeUnavailableException;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import io.github.aldepe.portfolio.domain.resume.Resume;
import io.github.aldepe.portfolio.domain.resume.ResumeDate;
import io.github.aldepe.portfolio.domain.resume.SkillGroup;
import io.github.aldepe.portfolio.domain.resume.SkillLevel;
import io.github.aldepe.portfolio.domain.resume.WorkExperience;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class JsonResumeFileSourceTest {

    private static final Path FIXTURES = Path.of("src/test/resources/jsonresume");

    private final JsonMapper jsonMapper = JsonMapper.builder().build();

    @Test
    void readsASampleResume() {
        Resume resume = sourceFor(FIXTURES.resolve("sample-resume.json")).load(ContentLanguage.EN);

        assertThat(resume.basics().name()).isEqualTo("Ana Test");
        assertThat(resume.basics().city()).isEqualTo("Madrid");
        assertThat(resume.basics().profiles()).hasSize(1);
        assertThat(resume.education()).hasSize(1);
    }

    @Test
    void readsYearOnlyAndFullDatesAndSortsJobs() {
        Resume resume = sourceFor(FIXTURES.resolve("sample-resume.json")).load(ContentLanguage.EN);

        WorkExperience current = resume.work().get(0);
        WorkExperience first = resume.work().get(1);

        assertThat(current.company()).isEqualTo("Current Job");
        assertThat(current.period().isOngoing()).isTrue();
        assertThat(first.period().start()).isEqualTo(ResumeDate.ofYear(2019));
        assertThat(first.period().end()).isEqualTo(ResumeDate.of(2021, 6));
    }

    @Test
    void readsTheSkillLevelWhenThereIsOne() {
        Resume resume = sourceFor(FIXTURES.resolve("sample-resume.json")).load(ContentLanguage.EN);

        assertThat(resume.skills()).extracting(SkillGroup::level)
                .containsExactly(SkillLevel.EXPERT, null);
    }

    @Test
    void failsClearlyWhenASkillLevelIsNotKnown() {
        assertThatThrownBy(() -> sourceFor(FIXTURES.resolve("bad-level-resume.json")).load(ContentLanguage.EN))
                .isInstanceOf(ResumeUnavailableException.class)
                .hasRootCauseMessage("Unknown skill level: Wizard");
    }

    @Test
    void failsClearlyWhenTheFileDoesNotExist() {
        assertThatThrownBy(() -> sourceFor(FIXTURES.resolve("missing.json")).load(ContentLanguage.EN))
                .isInstanceOf(ResumeUnavailableException.class)
                .hasMessageContaining("missing.json");
    }

    @Test
    void failsClearlyWhenADateIsNotValid() {
        assertThatThrownBy(() -> sourceFor(FIXTURES.resolve("bad-date-resume.json")).load(ContentLanguage.EN))
                .isInstanceOf(ResumeUnavailableException.class)
                .hasRootCauseMessage("Invalid date: June 2020");
    }

    @Test
    void theRealResumeInTheRepoIsValid() {
        Resume resume = sourceFor(Path.of("../data/resume.json")).load(ContentLanguage.EN);

        assertThat(resume.basics().name()).isNotBlank();
        assertThat(resume.work()).isNotEmpty();
    }

    @Test
    void theTranslatedResumesInTheRepoMatchTheEnglishOne() {
        JsonResumeFileSource source = new JsonResumeFileSource(Map.of(
                ContentLanguage.EN, Path.of("../data/resume.json"),
                ContentLanguage.CA, Path.of("../data/resume.ca.json"),
                ContentLanguage.ES, Path.of("../data/resume.es.json")), jsonMapper);
        Resume english = source.load(ContentLanguage.EN);

        for (ContentLanguage language : List.of(ContentLanguage.CA, ContentLanguage.ES)) {
            Resume translated = source.load(language);
            assertThat(translated.work()).extracting(WorkExperience::company)
                    .containsExactlyElementsOf(english.work().stream().map(WorkExperience::company).toList());
            assertThat(translated.skills()).extracting(SkillGroup::level)
                    .containsExactlyElementsOf(english.skills().stream().map(SkillGroup::level).toList());
        }
    }

    @Test
    void readsTheFileOfTheAskedLanguage() {
        JsonResumeFileSource source = new JsonResumeFileSource(Map.of(
                ContentLanguage.EN, FIXTURES.resolve("sample-resume.json"),
                ContentLanguage.ES, FIXTURES.resolve("sample-resume.es.json")), jsonMapper);

        assertThat(source.load(ContentLanguage.ES).basics().name()).isEqualTo("Ana Prueba");
    }

    @Test
    void usesTheEnglishFileWhenALanguageHasNone() {
        Resume resume = sourceFor(FIXTURES.resolve("sample-resume.json")).load(ContentLanguage.CA);

        assertThat(resume.basics().name()).isEqualTo("Ana Test");
    }

    @Test
    void needsTheEnglishFile() {
        Map<ContentLanguage, Path> onlySpanish = Map.of(ContentLanguage.ES, FIXTURES.resolve("sample-resume.es.json"));

        assertThatThrownBy(() -> new JsonResumeFileSource(onlySpanish, jsonMapper))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private JsonResumeFileSource sourceFor(Path file) {
        return new JsonResumeFileSource(Map.of(ContentLanguage.EN, file), jsonMapper);
    }
}
