import { formatDate } from '../utils/format';

const TYPE_LABEL = { comment: 'Comment', investigation: 'Investigation note', resolution: 'Resolution note' };

export default function CommentList({ comments }) {
  if (comments.length === 0) {
    return <p className="muted">No comments yet.</p>;
  }
  return (
    <ul className="comment-list">
      {comments.map((comment) => (
        <li key={comment._id} className={`comment type-${comment.type}`}>
          <div className="comment-head">
            <strong>{comment.author?.name}</strong>
            <span className="muted">{comment.author?.role}</span>
            {comment.type !== 'comment' && <span className="tag">{TYPE_LABEL[comment.type]}</span>}
            <span className="muted comment-time">{formatDate(comment.createdAt)}</span>
          </div>
          <p>{comment.text}</p>
        </li>
      ))}
    </ul>
  );
}
