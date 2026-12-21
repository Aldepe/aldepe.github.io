package io.github.aldepe.portfolio.application.post;

public interface ImportPostsUseCase {

    ImportResult importPosts();

    /**
     * How many posts were read from the archive and how many were kept for the site.
     */
    record ImportResult(int read, int kept) {
    }
}
