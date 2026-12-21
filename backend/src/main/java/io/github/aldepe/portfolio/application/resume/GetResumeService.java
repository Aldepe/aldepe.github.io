package io.github.aldepe.portfolio.application.resume;

import io.github.aldepe.portfolio.application.resume.port.ResumeSource;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import io.github.aldepe.portfolio.domain.resume.Resume;
import java.util.Objects;

public class GetResumeService implements GetResumeUseCase {

    private final ResumeSource resumeSource;

    public GetResumeService(ResumeSource resumeSource) {
        this.resumeSource = Objects.requireNonNull(resumeSource);
    }

    @Override
    public Resume getResume(ContentLanguage language) {
        return resumeSource.load(Objects.requireNonNull(language));
    }
}
