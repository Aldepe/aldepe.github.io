package io.github.aldepe.portfolio.infrastructure.linkedin;

import io.github.aldepe.portfolio.application.post.port.PostArchive;
import io.github.aldepe.portfolio.domain.post.Post;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.HttpClientErrorException;

/**
 * Downloads my posts from LinkedIn's Member Data Portability API (ADR-0018).
 * It reads every page of the MEMBER_SHARE_INFO domain, which has the same columns as Shares.csv.
 */
public class LinkedInSnapshotArchive implements PostArchive {

    private static final Logger log = LoggerFactory.getLogger(LinkedInSnapshotArchive.class);

    static final String SHARES = "MEMBER_SHARE_INFO";

    // A guard, in case LinkedIn keeps sending a next page.
    private static final int MAX_PAGES = 200;

    private final LinkedInApi api;
    private final LinkedInShareRows rows;

    public LinkedInSnapshotArchive(LinkedInApi api, Set<String> publicVisibilities) {
        this.api = api;
        this.rows = new LinkedInShareRows(publicVisibilities);
    }

    @Override
    public List<Post> readAll() {
        List<Map<String, String>> all = new ArrayList<>();
        for (int page = 0; page < MAX_PAGES; page++) {
            LinkedInSnapshotJson snapshot = fetch(page);
            if (snapshot == null) {
                break;
            }
            all.addAll(snapshot.rows());
            if (!snapshot.hasNextPage()) {
                break;
            }
        }
        logColumns(all);
        return rows.toPosts(all);
    }

    private LinkedInSnapshotJson fetch(int page) {
        try {
            return api.snapshot(SHARES, page);
        } catch (HttpClientErrorException e) {
            // LinkedIn answers 404 "No data found" after the last page, or when there are no posts.
            if (e.getStatusCode() == HttpStatus.NOT_FOUND) {
                return null;
            }
            if (e.getStatusCode() == HttpStatus.UNAUTHORIZED) {
                throw new IllegalStateException("LinkedIn refused the token. It lasts 60 days: create a new one"
                        + " and save it in the LINKEDIN_TOKEN secret (see docs/linkedin-token.md).", e);
            }
            throw e;
        }
    }

    // Only the column names, to check they are the expected ones.
    private static void logColumns(List<Map<String, String>> all) {
        Set<String> columns = new TreeSet<>();
        all.forEach(row -> columns.addAll(row.keySet()));
        log.info("LinkedIn sent {} post row(s) with columns {}", all.size(), columns);
    }
}
