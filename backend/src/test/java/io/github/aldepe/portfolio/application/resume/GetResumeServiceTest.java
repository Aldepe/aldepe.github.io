package io.github.aldepe.portfolio.application.resume;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.aldepe.portfolio.application.resume.port.ResumeUnavailableException;
import io.github.aldepe.portfolio.domain.resume.Basics;
import io.github.aldepe.portfolio.domain.resume.Resume;
import org.junit.jupiter.api.Test;

class GetResumeServiceTest {

    @Test
    void returnsTheResumeFromTheSource() {
        Resume resume = new Resume(
                new Basics("Ana", null, null, null, null, null, null, null),
                null, null, null, null, null);
        GetResumeService service = new GetResumeService(() -> resume);

        assertThat(service.getResume()).isSameAs(resume);
    }

    @Test
    void letsSourceErrorsReachTheCaller() {
        GetResumeService service = new GetResumeService(() -> {
            throw new ResumeUnavailableException("file missing", null);
        });

        assertThatThrownBy(service::getResume).isInstanceOf(ResumeUnavailableException.class);
    }
}
