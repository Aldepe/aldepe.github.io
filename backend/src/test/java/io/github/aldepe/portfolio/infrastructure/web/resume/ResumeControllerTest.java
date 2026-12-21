package io.github.aldepe.portfolio.infrastructure.web.resume;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

import io.github.aldepe.portfolio.application.resume.GetResumeUseCase;
import io.github.aldepe.portfolio.application.resume.port.ResumeUnavailableException;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import io.github.aldepe.portfolio.domain.resume.Basics;
import io.github.aldepe.portfolio.domain.resume.DateRange;
import io.github.aldepe.portfolio.domain.resume.Resume;
import io.github.aldepe.portfolio.domain.resume.ResumeDate;
import io.github.aldepe.portfolio.domain.resume.WorkExperience;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(ResumeController.class)
@Import(ResumeResponseMapper.class)
class ResumeControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private GetResumeUseCase getResume;

    @Test
    void returnsTheResumeAsJson() {
        given(getResume.getResume(ContentLanguage.EN)).willReturn(sampleResume());

        var response = mvc.get().uri("/api/v1/resume").exchange();

        assertThat(response).hasStatusOk();
        assertThat(response).bodyJson().extractingPath("$.basics.name").isEqualTo("Ana Test");
        assertThat(response).bodyJson().extractingPath("$.work[0].period.start").isEqualTo("2024-03");
        assertThat(response).bodyJson().extractingPath("$.work[0].period.current").isEqualTo(true);
        assertThat(response).bodyJson().extractingPath("$.work[1].period.end").isEqualTo("2023");
    }

    @Test
    void returnsTheResumeInTheAskedLanguage() {
        given(getResume.getResume(ContentLanguage.CA)).willReturn(sampleResume());

        assertThat(mvc.get().uri("/api/v1/resume?lang=ca").exchange()).hasStatusOk();
    }

    @Test
    void rejectsAnUnknownLanguageWithAProblem() {
        var response = mvc.get().uri("/api/v1/resume?lang=fr").exchange();

        assertThat(response).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(response).hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void rejectsAnUnknownVersionWithAProblem() {
        var response = mvc.get().uri("/api/v9/resume").exchange();

        assertThat(response).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(response).hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void returnsServiceUnavailableWhenTheCvCannotBeLoaded() {
        given(getResume.getResume(ContentLanguage.EN))
                .willThrow(new ResumeUnavailableException("C:/secret/path/resume.json missing", null));

        var response = mvc.get().uri("/api/v1/resume").exchange();

        assertThat(response).hasStatus(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(response).hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(response).bodyJson().extractingPath("$.title").isEqualTo("CV not available");
        assertThat(response).bodyText().doesNotContain("secret");
    }

    private static Resume sampleResume() {
        WorkExperience current = new WorkExperience("New Corp", "Senior", null,
                DateRange.since(ResumeDate.of(2024, 3)), List.of());
        WorkExperience past = new WorkExperience("Old Corp", "Junior", "Bank project",
                new DateRange(ResumeDate.ofYear(2020), ResumeDate.ofYear(2023)), List.of("Built things"));
        return new Resume(
                new Basics("Ana Test", "Developer", null, null, null, "Madrid", "ES", List.of()),
                List.of(past, current), null, null, null, null);
    }
}
