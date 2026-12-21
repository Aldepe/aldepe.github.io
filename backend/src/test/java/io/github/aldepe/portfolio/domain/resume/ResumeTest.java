package io.github.aldepe.portfolio.domain.resume;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class ResumeTest {

    private final Basics basics = new Basics("Ana", null, null, null, null, null, null, null);

    @Test
    void keepsMostRecentJobFirst() {
        WorkExperience older = job("Old Corp", ResumeDate.ofYear(2020));
        WorkExperience newer = job("New Corp", ResumeDate.of(2024, 3));

        Resume resume = new Resume(basics, List.of(older, newer), null, null, null, null);

        assertThat(resume.work()).extracting(WorkExperience::company)
                .containsExactly("New Corp", "Old Corp");
    }

    @Test
    void missingListsBecomeEmpty() {
        Resume resume = new Resume(basics, null, null, null, null, null);

        assertThat(resume.work()).isEmpty();
        assertThat(resume.projects()).isEmpty();
    }

    private static WorkExperience job(String company, ResumeDate start) {
        return new WorkExperience(company, "Developer", null, DateRange.since(start), List.of());
    }
}
