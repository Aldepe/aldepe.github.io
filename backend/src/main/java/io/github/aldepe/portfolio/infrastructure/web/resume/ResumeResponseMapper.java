package io.github.aldepe.portfolio.infrastructure.web.resume;

import io.github.aldepe.portfolio.domain.resume.Basics;
import io.github.aldepe.portfolio.domain.resume.DateRange;
import io.github.aldepe.portfolio.domain.resume.Education;
import io.github.aldepe.portfolio.domain.resume.Project;
import io.github.aldepe.portfolio.domain.resume.Resume;
import io.github.aldepe.portfolio.domain.resume.ResumeDate;
import io.github.aldepe.portfolio.domain.resume.WorkExperience;
import io.github.aldepe.portfolio.infrastructure.web.resume.ResumeResponse.BasicsResponse;
import io.github.aldepe.portfolio.infrastructure.web.resume.ResumeResponse.EducationResponse;
import io.github.aldepe.portfolio.infrastructure.web.resume.ResumeResponse.LanguageResponse;
import io.github.aldepe.portfolio.infrastructure.web.resume.ResumeResponse.PeriodResponse;
import io.github.aldepe.portfolio.infrastructure.web.resume.ResumeResponse.ProfileResponse;
import io.github.aldepe.portfolio.infrastructure.web.resume.ResumeResponse.ProjectResponse;
import io.github.aldepe.portfolio.infrastructure.web.resume.ResumeResponse.SkillGroupResponse;
import io.github.aldepe.portfolio.infrastructure.web.resume.ResumeResponse.WorkResponse;
import java.net.URI;
import org.springframework.stereotype.Component;

@Component
class ResumeResponseMapper {

    ResumeResponse toResponse(Resume resume) {
        return new ResumeResponse(
                toBasics(resume.basics()),
                resume.work().stream().map(this::toWork).toList(),
                resume.education().stream().map(this::toEducation).toList(),
                resume.skills().stream().map(s -> new SkillGroupResponse(s.name(), s.level(), s.keywords())).toList(),
                resume.languages().stream().map(l -> new LanguageResponse(l.language(), l.fluency())).toList(),
                resume.projects().stream().map(this::toProject).toList());
    }

    private BasicsResponse toBasics(Basics basics) {
        return new BasicsResponse(
                basics.name(),
                basics.headline(),
                basics.email(),
                text(basics.website()),
                basics.summary(),
                basics.city(),
                basics.countryCode(),
                basics.profiles().stream()
                        .map(p -> new ProfileResponse(p.network(), p.username(), text(p.url())))
                        .toList());
    }

    private WorkResponse toWork(WorkExperience work) {
        return new WorkResponse(work.company(), work.position(), work.context(), toPeriod(work.period()),
                work.highlights());
    }

    private EducationResponse toEducation(Education education) {
        return new EducationResponse(education.institution(), education.area(), education.studyType(),
                toPeriod(education.period()));
    }

    private ProjectResponse toProject(Project project) {
        return new ProjectResponse(project.name(), project.description(), text(project.url()), project.keywords());
    }

    private PeriodResponse toPeriod(DateRange range) {
        String end = range.endDate().map(this::format).orElse(null);
        return new PeriodResponse(format(range.start()), end, range.isOngoing());
    }

    private String format(ResumeDate date) {
        return date.hasMonth() ? "%d-%02d".formatted(date.year(), date.month()) : String.valueOf(date.year());
    }

    private static String text(URI uri) {
        return uri == null ? null : uri.toString();
    }
}
