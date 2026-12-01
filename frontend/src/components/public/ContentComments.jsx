import React, { useState, useEffect, useMemo } from 'react';
import { Button, Input, Avatar, Spin, message } from 'antd';
import { MessageOutlined, SendOutlined, UserOutlined, RollbackOutlined } from '@ant-design/icons';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';

const { TextArea } = Input;

const formatCommentDate = (dateStr) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  } catch {
    return String(dateStr);
  }
};

const getInitials = (name) => {
  const parts = String(name || 'V').trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'V';
};

const ContentComments = ({ contentId, darkMode = false }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);

  const fetchComments = async () => {
    if (!contentId) return;
    setLoading(true);
    try {
      const { data } = await axios.get(`/api/public/content/${contentId}/comments`);
      if (data?.success && Array.isArray(data.comments)) {
        setComments(data.comments);
      } else {
        setComments([]);
      }
    } catch {
      setComments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [contentId]);

  const { topLevelComments, repliesByParent } = useMemo(() => {
    const top = [];
    const repliesMap = {};
    for (const c of comments) {
      if (c.parent_id) {
        if (!repliesMap[c.parent_id]) repliesMap[c.parent_id] = [];
        repliesMap[c.parent_id].push(c);
      } else {
        top.push(c);
      }
    }
    // Show replies chronologically (oldest first)
    Object.values(repliesMap).forEach((arr) => arr.reverse());
    return { topLevelComments: top, repliesByParent: repliesMap };
  }, [comments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!contentId) return;

    const cleanName = authorName.trim();
    const cleanEmail = authorEmail.trim();
    const cleanText = commentText.trim();

    if (cleanName.length < 2) {
      message.warning('Please enter your name.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      message.warning('Please enter a valid email address.');
      return;
    }
    if (cleanText.length < 2) {
      message.warning('Please write a comment before posting.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await axios.post(`/api/public/content/${contentId}/comments`, {
        author_name: cleanName,
        author_email: cleanEmail,
        comment_text: cleanText,
        parent_id: replyTo?.id || null,
        user_id: user?.id || null
      });
      if (data?.success && data.comment) {
        setComments((prev) => [data.comment, ...prev]);
        setCommentText('');
        setReplyTo(null);
        message.success('Comment posted!');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Could not post comment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!contentId) return null;

  const cardBg = darkMode ? '#1e293b' : '#ffffff';
  const cardBorder = darkMode ? '1px solid #334155' : '1px solid #e2e8f0';
  const textPrimary = darkMode ? '#f1f5f9' : '#0f172a';
  const textMuted = darkMode ? '#94a3b8' : '#64748b';
  const innerBg = darkMode ? '#0f172a' : '#f8fafc';

  const renderCommentItem = (item, isReply = false) => (
    <div
      key={item.id}
      style={{
        display: 'flex',
        gap: 12,
        padding: isReply ? '12px 14px' : '16px',
        borderRadius: 12,
        background: isReply ? (darkMode ? '#152033' : '#f1f5f9') : innerBg,
        border: darkMode ? '1px solid #293548' : '1px solid #e2e8f0',
        marginLeft: isReply ? 36 : 0
      }}
    >
      <Avatar
        size={isReply ? 32 : 38}
        style={{
          background: isReply ? '#6366f1' : '#0AAEEF',
          fontWeight: 700,
          fontSize: isReply ? 12 : 14,
          flexShrink: 0
        }}
      >
        {getInitials(item.author_name)}
      </Avatar>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: textPrimary }}>
            {item.author_name}
          </span>
          <span style={{ fontSize: 11.5, color: textMuted }}>
            {formatCommentDate(item.created_at)}
          </span>
        </div>

        <div style={{
          marginTop: 6,
          fontSize: 13.5,
          lineHeight: 1.6,
          color: darkMode ? '#cbd5e1' : '#334155',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word'
        }}>
          {item.comment_text}
        </div>

        {!isReply && (
          <div style={{ marginTop: 8 }}>
            <button
              type="button"
              onClick={() => setReplyTo(item)}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                fontSize: 12,
                fontWeight: 600,
                color: '#0AAEEF',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <RollbackOutlined /> Reply
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      id="content-comments-section"
      style={{
        marginTop: 28,
        background: cardBg,
        border: cardBorder,
        borderRadius: 16,
        padding: '24px',
        boxShadow: darkMode ? '0 4px 20px rgba(0,0,0,0.25)' : '0 4px 20px rgba(15,23,42,0.05)'
      }}
    >
      {/* Section Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 18,
        paddingBottom: 12,
        borderBottom: cardBorder
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: 'rgba(10, 174, 239, 0.12)',
            color: '#0AAEEF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16
          }}>
            <MessageOutlined />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: textPrimary }}>
              Comments ({comments.length})
            </h3>
            <div style={{ fontSize: 12, color: textMuted }}>
              Share your thoughts or read what other visitors are saying
            </div>
          </div>
        </div>
      </div>

      {/* Add Comment Form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
        {replyTo && (
          <div style={{
            marginBottom: 10,
            padding: '6px 12px',
            borderRadius: 8,
            background: darkMode ? 'rgba(10,174,239,0.12)' : '#EFF6FF',
            fontSize: 12,
            color: textPrimary,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>
              Replying to <strong>{replyTo.author_name}</strong>
            </span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 600, fontSize: 12 }}
            >
              Cancel
            </button>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 12 }}>
          <Input
            prefix={<UserOutlined style={{ color: textMuted }} />}
            placeholder="xxx"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            maxLength={120}
            style={{ borderRadius: 10, height: 40 }}
          />
          <Input
            type="email"
            placeholder="xxx@gmail.com"
            value={authorEmail}
            onChange={(e) => setAuthorEmail(e.target.value)}
            maxLength={190}
            style={{ borderRadius: 10, height: 40 }}
          />
        </div>

        <TextArea
          rows={3}
          placeholder={replyTo ? `Write your reply to ${replyTo.author_name}...` : 'Write a comment...'}
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          maxLength={2000}
          showCount
          style={{ borderRadius: 10, marginBottom: 28 }}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            icon={<SendOutlined />}
            style={{
              borderRadius: 10,
              height: 40,
              padding: '0 22px',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #0AAEEF, #2563EB)',
              border: 'none'
            }}
          >
            {replyTo ? 'Post Reply' : 'Post Comment'}
          </Button>
        </div>
      </form>

      {/* Visitors Comments List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <Spin size="small" /> <span style={{ fontSize: 13, color: textMuted, marginLeft: 8 }}>Loading comments...</span>
        </div>
      ) : topLevelComments.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '24px 16px',
          borderRadius: 12,
          background: innerBg,
          border: darkMode ? '1px dashed #334155' : '1px dashed #cbd5e1',
          color: textMuted,
          fontSize: 13
        }}>
          No comments yet. Be the first to share your thoughts!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {topLevelComments.map((comment) => (
            <div key={comment.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {renderCommentItem(comment, false)}
              {(repliesByParent[comment.id] || []).map((reply) => renderCommentItem(reply, true))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ContentComments;
