package io.github.aldepe.portfolio.application.post.port;

import io.github.aldepe.portfolio.domain.post.Post;
import java.util.List;

/**
 * The posts that are ready to be shown on the site.
 */
public interface PostSource {

    List<Post> publishedPosts();
}
