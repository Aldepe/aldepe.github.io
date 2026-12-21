package io.github.aldepe.portfolio.application.resume;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.aldepe.portfolio.application.resume.port.ResumeUnavailableException;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import io.github.aldepe.portfolio.domain.resume.Basics;
import io.github.aldepe.portfolio.domain.resume.Resume;
import org.junit.jupiter.api.Test;

class GetResumeServiceTest {

    @Test
    void returnsTheResumeInTheAskedLanguage() {
        GetResumeService service = new GetResumeService(language -> resumeNamed(language.code()));

        assertThat(service.getResume(ContentLanguage.CA).basics().name()).isEqualTo("ca");
    }

    @Test
    void letsSourceErrorsReachTheCaller() {
        GetResumeService service = new GetResumeService(language -> {
            throw new ResumeUnavailableException("file missing", null);
        });

        assertThatThrownBy(() -> service.getResume(ContentLanguage.EN))
                .isInstanceOf(ResumeUnavailableException.class);
    }

    private static Resume resumeNamed(String name) {
        return new Resume(new Basics(name, null, null, null, null, null, null, null), null, null, null, null, null);
    }
}
