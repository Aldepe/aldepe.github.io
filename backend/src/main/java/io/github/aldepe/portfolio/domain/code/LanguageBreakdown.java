package io.github.aldepe.portfolio.domain.code;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * How much code I have written in each language, added up over several repositories.
 * Languages under the minimum share are grouped as "Other" so the chart stays readable.
 */
public final class LanguageBreakdown {

    public static final String OTHER = "Other";

    private final Map<String, Long> bytesByLanguage = new HashMap<>();

    public LanguageBreakdown add(Map<String, Long> repositoryLanguages) {
        repositoryLanguages.forEach((language, bytes) -> bytesByLanguage.merge(language, bytes, Long::sum));
        return this;
    }

    public long totalBytes() {
        return bytesByLanguage.values().stream().mapToLong(Long::longValue).sum();
    }

    /**
     * @param minimumPercent languages below this go into "Other"
     */
    public List<LanguageShare> shares(double minimumPercent) {
        long total = totalBytes();
        if (total == 0) {
            return List.of();
        }
        List<LanguageShare> shares = new ArrayList<>();
        long otherBytes = 0;
        for (Map.Entry<String, Long> entry : bytesByLanguage.entrySet()) {
            double percent = percentOf(entry.getValue(), total);
            if (percent >= minimumPercent) {
                shares.add(new LanguageShare(entry.getKey(), entry.getValue(), percent));
            } else {
                otherBytes += entry.getValue();
            }
        }
        shares.sort(Comparator.comparingLong(LanguageShare::bytes).reversed()
                .thenComparing(LanguageShare::language));
        if (otherBytes > 0) {
            shares.add(new LanguageShare(OTHER, otherBytes, percentOf(otherBytes, total)));
        }
        return List.copyOf(shares);
    }

    private static double percentOf(long bytes, long total) {
        // One decimal is enough for a chart.
        return Math.round(bytes * 1000.0 / total) / 10.0;
    }
}
