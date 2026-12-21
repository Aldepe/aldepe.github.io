package io.github.aldepe.portfolio.application.post;

import io.github.aldepe.portfolio.application.post.port.PostArchive;
import io.github.aldepe.portfolio.application.post.port.PostStore;
import io.github.aldepe.portfolio.domain.post.Post;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * Copies the public posts of an archive into the store used by the site.
 * Private posts never leave the archive.
 */
public class ImportPostsService implements ImportPostsUseCase {

    private final PostArchive archive;
    private final PostStore store;

    public ImportPostsService(PostArchive archive, PostStore store) {
        this.archive = Objects.requireNonNull(archive);
        this.store = Objects.requireNonNull(store);
    }

    @Override
    public ImportResult importPosts() {
        List<Post> all = archive.readAll();
        List<Post> publicPosts = all.stream()
                .filter(Post::publiclyVisible)
                .sorted(Comparator.comparing(Post::publishedAt).reversed())
                .toList();
        store.replaceAll(publicPosts);
        return new ImportResult(all.size(), publicPosts.size());
    }
}
