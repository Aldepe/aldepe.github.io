package io.github.aldepe.portfolio.application.post.port;

import io.github.aldepe.portfolio.domain.post.Post;
import java.util.List;

/**
 * A full export of my posts, private ones included. It is only read by the import.
 */
public interface PostArchive {

    List<Post> readAll();
}
