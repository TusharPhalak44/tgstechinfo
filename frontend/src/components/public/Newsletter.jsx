import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Space } from 'antd';
import { MailOutlined, SendOutlined, UserOutlined } from '@ant-design/icons';
import axios from 'axios';
import { useFeedbackModal } from '../../context/FeedbackModalContext';

const { Title, Text } = Typography;

const Newsletter = () => {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const { showSuccess, showInfo, showError } = useFeedbackModal();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await axios.post('/api/public/newsletter', {
        email: (values.email || '').trim(),
        name: (values.name || '').trim() || null,
        source: 'general_form',
        source_page_url: typeof window !== 'undefined' ? window.location.href : null,
        source_page_title: typeof document !== 'undefined' ? document.title : null,
        interest_type: 'general',
        interest_value: 'all'
      });
      if (res.data?.alreadySubscribed) {
        showInfo(
          'Already Subscribed 📬',
          res.data?.message || 'This email address is already subscribed to our newsletter.'
        );
        return;
      }
      showSuccess(
        'Subscribed Successfully! 🎉',
        res.data?.message || 'Thank you for subscribing to TGS Tech Info! We have sent a confirmation email to your inbox.'
      );
      form.resetFields();
    } catch (error) {
      console.error('Newsletter subscription error:', error);
      const errMsg = error.response?.data?.message;
      const isAlreadySub = error.response?.status === 409 || error.response?.data?.alreadySubscribed || (errMsg && errMsg.toLowerCase().includes('already subscribed'));
      if (isAlreadySub) {
        showInfo(
          'Already Subscribed 📬',
          errMsg || 'This email address is already subscribed to our newsletter updates.'
        );
      } else if (error.response?.status === 400) {
        showError(
          'Invalid Email Address',
          errMsg || 'Please enter a valid business email address.'
        );
      } else {
        showError(
          'Subscription Notice',
          errMsg || 'Failed to complete subscription. Please verify your email and try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-fuchsia-500 p-10">
      <Card className="mx-auto max-w-[600px]">
        <div className="mb-6 text-center">
          <Title level={2}>Subscribe to Newsletter</Title>
          <Text type="secondary">
            Stay updated with the latest technology insights and industry trends
          </Text>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
        >
          <Form.Item
            name="email"
            rules={[
              { required: true, message: 'Please enter your email' },
              { type: 'email', message: 'Please enter a valid email' }
            ]}
          >
            <Input 
              size="large" 
              prefix={<MailOutlined />} 
              placeholder="Enter your email address" 
            />
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              block 
              size="large"
              icon={<SendOutlined />}
              loading={loading}
              className="border-0 bg-gradient-to-r from-indigo-500 via-purple-500 to-fuchsia-500"
            >
              Subscribe Now
            </Button>
          </Form.Item>
        </Form>

        <div className="text-center">
          <Text type="secondary" className="text-[12px]">
            We respect your privacy. Unsubscribe at any time.
          </Text>
        </div>
      </Card>
    </div>
  );
};

export default Newsletter;