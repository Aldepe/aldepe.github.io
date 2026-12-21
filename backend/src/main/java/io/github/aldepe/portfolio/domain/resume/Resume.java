package io.github.aldepe.portfolio.domain.resume;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * The whole CV. Jobs and studies are always kept with the most recent first,
 * whatever order they come in.
 */
public record Resume(
        Basics basics,
        List<WorkExperience> work,
        List<Education> education,
        List<SkillGroup> skills,
        List<SpokenLanguage> languages,
        List<Project> projects) {

    private static final Comparator<DateRange> MOST_RECENT_FIRST =
            Comparator.comparing(DateRange::start).reversed();

    public Resume {
        Objects.requireNonNull(basics, "basics are required");
        work = sorted(work, Comparator.comparing(WorkExperience::period, MOST_RECENT_FIRST));
        education = sorted(education, Comparator.comparing(Education::period, MOST_RECENT_FIRST));
        skills = skills == null ? List.of() : List.copyOf(skills);
        languages = languages == null ? List.of() : List.copyOf(languages);
        projects = projects == null ? List.of() : List.copyOf(projects);
    }

    private static <T> List<T> sorted(List<T> items, Comparator<T> order) {
        return items == null ? List.of() : items.stream().sorted(order).toList();
    }
}
