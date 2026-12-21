package io.github.aldepe.portfolio.infrastructure.resume.jsonresume;

import io.github.aldepe.portfolio.domain.resume.Basics;
import io.github.aldepe.portfolio.domain.resume.DateRange;
import io.github.aldepe.portfolio.domain.resume.Education;
import io.github.aldepe.portfolio.domain.resume.Project;
import io.github.aldepe.portfolio.domain.resume.Resume;
import io.github.aldepe.portfolio.domain.resume.ResumeDate;
import io.github.aldepe.portfolio.domain.resume.SkillGroup;
import io.github.aldepe.portfolio.domain.resume.SkillLevel;
import io.github.aldepe.portfolio.domain.resume.SocialProfile;
import io.github.aldepe.portfolio.domain.resume.SpokenLanguage;
import io.github.aldepe.portfolio.domain.resume.WorkExperience;
import java.net.URI;
import java.util.List;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Turns a JSON Resume document into the domain model.
 */
class JsonResumeMapper {

    // JSON Resume dates can be "2023", "2023-06" or "2023-06-15". The day is not used.
    private static final Pattern DATE = Pattern.compile("(\\d{4})(?:-(\\d{2}))?(?:-\\d{2})?");

    Resume toResume(JsonResumeDocument document) {
        if (document.basics() == null) {
            throw new IllegalArgumentException("The CV has no basics section");
        }
        return new Resume(
                toBasics(document.basics()),
                mapAll(document.work(), this::toWork),
                mapAll(document.education(), this::toEducation),
                mapAll(document.skills(), this::toSkillGroup),
                mapAll(document.languages(), lang -> new SpokenLanguage(lang.language(), lang.fluency())),
                mapAll(document.projects(), this::toProject));
    }

    private SkillGroup toSkillGroup(JsonResumeDocument.Skill skill) {
        // The level is optional in JSON Resume.
        SkillLevel level = skill.level() == null || skill.level().isBlank() ? null : SkillLevel.fromName(skill.level());
        return new SkillGroup(skill.name(), level, skill.keywords());
    }

    private Basics toBasics(JsonResumeDocument.Basics basics) {
        JsonResumeDocument.Location location = basics.location();
        return new Basics(
                basics.name(),
                basics.label(),
                basics.email(),
                toUri(basics.url()),
                basics.summary(),
                location == null ? null : location.city(),
                location == null ? null : location.countryCode(),
                mapAll(basics.profiles(),
                        profile -> new SocialProfile(profile.network(), profile.username(), toUri(profile.url()))));
    }

    private WorkExperience toWork(JsonResumeDocument.Work work) {
        return new WorkExperience(
                work.name(),
                work.position(),
                work.description(),
                toRange(work.startDate(), work.endDate()),
                work.highlights());
    }

    private Education toEducation(JsonResumeDocument.Education education) {
        return new Education(
                education.institution(),
                education.area(),
                education.studyType(),
                toRange(education.startDate(), education.endDate()));
    }

    private Project toProject(JsonResumeDocument.Project project) {
        return new Project(project.name(), project.description(), toUri(project.url()), project.keywords());
    }

    private DateRange toRange(String start, String end) {
        if (start == null) {
            throw new IllegalArgumentException("Missing start date");
        }
        return new DateRange(toDate(start), end == null ? null : toDate(end));
    }

    private ResumeDate toDate(String value) {
        Matcher matcher = DATE.matcher(value.trim());
        if (!matcher.matches()) {
            throw new IllegalArgumentException("Invalid date: " + value);
        }
        int year = Integer.parseInt(matcher.group(1));
        String month = matcher.group(2);
        return month == null ? ResumeDate.ofYear(year) : ResumeDate.of(year, Integer.parseInt(month));
    }

    private static URI toUri(String value) {
        return value == null || value.isBlank() ? null : URI.create(value);
    }

    private static <S, T> List<T> mapAll(List<S> items, Function<S, T> mapper) {
        return items == null ? List.of() : items.stream().map(mapper).toList();
    }
}
