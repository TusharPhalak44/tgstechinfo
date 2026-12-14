import React, { useState, useEffect } from 'react';
import { Table, Button, Input, message, Tag, Badge, Segmented, Select, Modal, Descriptions, Popconfirm, Space, Tooltip, DatePicker } from 'antd';
import {
  SearchOutlined, ReloadOutlined,
  FileTextOutlined, UserOutlined,
  TableOutlined, ArrowLeftOutlined, DatabaseOutlined,
  FileExcelOutlined, VideoCameraOutlined, UsergroupAddOutlined, CalendarOutlined, PhoneOutlined, BankOutlined, IdcardOutlined,
  MailOutlined, SendOutlined, CheckCircleOutlined, ClockCircleOutlined, EyeOutlined, DeleteOutlined, InfoCircleOutlined,
  CloseCircleOutlined, GlobalOutlined
} from '@ant-design/icons';
import axios from 'axios';
import moment from 'moment';
import { useLocation } from 'react-router-dom';
import { formatDateForCSV, formatDateForDisplay, DATE_FORMATS, formatTimestampForFilename } from '../../utils/dateHelper';
import { formatDisplayPhone } from '../../utils/countryCodes';
import { matchesSmartSearch } from '../../utils/adminSearchHelper';

const { RangePicker } = DatePicker;

const isWithinDateRange = (dateVal, range) => {
  if (!range || !range[0] || !range[1]) return true;
  if (!dateVal) return false;
  const d = moment(dateVal).format('YYYY-MM-DD');
  const start = range[0].format('YYYY-MM-DD');
  const end = range[1].format('YYYY-MM-DD');
  return d >= start && d <= end;
};

const StatCard = ({ icon, label, value, color }) => (
  <div style={{
    background: '#fff', borderRadius: 12, padding: '20px 24px',
    border: '1px solid #f0f0f0', flex: 1, minWidth: 160,
    display: 'flex', alignItems: 'center', gap: 16,
    boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
  }}>
    <div style={{
      width: 44, height: 44, borderRadius: 10,
      background: color + '15', display: 'flex',
      alignItems: 'center', justifyContent: 'center', flexShrink: 0
    }}>
      <span style={{ color, fontSize: 20 }}>{icon}</span>
    </div>
    <div>
      <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1a2e', lineHeight: 1.2 }}>{value}</div>
      <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>{label}</div>
    </div>
  </div>
);

// Helper for exporting data table to Excel CSV with UTF-8 BOM
const exportToExcel = (columns, rows, fileNamePrefix = 'form_submissions') => {
  if (!rows || rows.length === 0) {
    message.warning('No records available to export');
    return;
  }

  const colKeys = columns && columns.length > 0
    ? columns.map(c => c.field || c.dataIndex || c)
    : Object.keys(rows[0]);

  const headerLabels = columns && columns.length > 0
    ? columns.map(c => c.label || c.title || c.field)
    : colKeys.map(k => k.replace(/_/g, ' ').toUpperCase());

  const escapeCell = (val) => {
    if (val === null || val === undefined) return '""';
    let str = typeof val === 'object' ? JSON.stringify(val) : String(val);
    str = str.replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvContent = [
    headerLabels.map(escapeCell).join(','),
    ...rows.map(row => colKeys.map(key => escapeCell(row[key])).join(','))
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${fileNamePrefix}_${formatTimestampForFilename()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  message.success(`Exported ${rows.length} records to Excel successfully!`);
};

const AdminSubmissions = () => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('forms'); // 'forms' | 'webinars' | 'contacts' | 'newsletter'
  const [tables, setTables] = useState([]);
  const [loadingTables, setLoadingTables] = useState(true);
  const [searchTable, setSearchTable] = useState(() => new URLSearchParams(location.search).get('search') || '');
  const [builderTypeFilter, setBuilderTypeFilter] = useState('all');
  const [authorFilter, setAuthorFilter] = useState('all');
  const [recordsFilter, setRecordsFilter] = useState('all');
  const [tableDateFilter, setTableDateFilter] = useState(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search).get('search');
    if (q !== null) {
      setSearchTable(q);
      setActiveTab('forms');
    }
  }, [location.search]);

  // Webinar Registrations state
  const [webinarRegistrations, setWebinarRegistrations] = useState([]);
  const [loadingWebinarRegs, setLoadingWebinarRegs] = useState(false);
  const [webinarSearch, setWebinarSearch] = useState('');
  const [webinarFilterId, setWebinarFilterId] = useState(null);
  const [webinarPlatformFilter, setWebinarPlatformFilter] = useState('all');
  const [webinarCompanyFilter, setWebinarCompanyFilter] = useState('all');
  const [webinarDateRange, setWebinarDateRange] = useState(null);

  // Contact Form Submissions state
  const [contactSubmissions, setContactSubmissions] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const [contactCategoryFilter, setContactCategoryFilter] = useState('all');
  const [contactStatusFilter, setContactStatusFilter] = useState('all');
  const [contactDateRange, setContactDateRange] = useState(null);
  const [selectedContact, setSelectedContact] = useState(null);

  // Newsletter Subscriptions state
  const [newsletterSubscribers, setNewsletterSubscribers] = useState([]);
  const [loadingNewsletter, setLoadingNewsletter] = useState(false);
  const [newsletterSearch, setNewsletterSearch] = useState('');
  const [newsletterStatusFilter, setNewsletterStatusFilter] = useState('all');
  const [newsletterDateRange, setNewsletterDateRange] = useState(null);
  const [selectedSubscriber, setSelectedSubscriber] = useState(null);
  const [subscriberDetailData, setSubscriberDetailData] = useState(null);
  const [loadingSubscriberDetail, setLoadingSubscriberDetail] = useState(false);

  // Case Study Submissions state
  const [caseStudySubmissions, setCaseStudySubmissions] = useState([]);
  const [loadingCaseStudies, setLoadingCaseStudies] = useState(false);
  const [caseStudySearch, setCaseStudySearch] = useState('');
  const [caseStudyAssetFilter, setCaseStudyAssetFilter] = useState('all');
  const [caseStudyPdfFilter, setCaseStudyPdfFilter] = useState('all');
  const [caseStudyDateRange, setCaseStudyDateRange] = useState(null);
  const [selectedCaseStudyLead, setSelectedCaseStudyLead] = useState(null);

  // Table details view state
  const [selectedTable, setSelectedTable] = useState(null);
  const [tableDetails, setTableDetails] = useState({ columns: [], rows: [], total: 0, content: null });
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailSearch, setDetailSearch] = useState('');
  const [detailDateRange, setDetailDateRange] = useState(null);
  const [detailPage, setDetailPage] = useState(1);

  useEffect(() => {
    fetchTables();
    fetchWebinarRegistrations();
    fetchContactSubmissions();
    fetchNewsletterSubscribers();
    fetchCaseStudySubmissions();
  }, []);

  const fetchTables = async (dateOverride = tableDateFilter) => {
    setLoadingTables(true);
    try {
      const dateStr = dateOverride ? dateOverride.format('YYYY-MM-DD') : null;
      const res = await axios.get('/api/admin/submission-tables', {
        params: dateStr ? { date: dateStr } : {}
      });
      if (res.data?.success) {
        setTables(res.data.tables || []);
      } else {
        message.error('Failed to load submission tables');
      }
    } catch (err) {
      console.error('Error loading submission tables:', err);
      message.error('Failed to fetch submission tables from database');
    } finally {
      setLoadingTables(false);
    }
  };

  const fetchWebinarRegistrations = async () => {
    setLoadingWebinarRegs(true);
    try {
      const res = await axios.get('/api/admin/webinar-registrations');
      if (res.data?.success) {
        setWebinarRegistrations(res.data.registrations || []);
      }
    } catch (err) {
      console.error('Error loading webinar registrations:', err);
    } finally {
      setLoadingWebinarRegs(false);
    }
  };

  const fetchContactSubmissions = async () => {
    setLoadingContacts(true);
    try {
      const res = await axios.get('/api/admin/contact-submissions');
      if (res.data?.success) {
        setContactSubmissions(res.data.submissions || []);
      } else if (Array.isArray(res.data)) {
        setContactSubmissions(res.data);
      }
    } catch (err) {
      console.error('Error loading contact submissions:', err);
    } finally {
      setLoadingContacts(false);
    }
  };

  const fetchNewsletterSubscribers = async () => {
    setLoadingNewsletter(true);
    try {
      const res = await axios.get('/api/admin/newsletter');
      if (Array.isArray(res.data)) {
        setNewsletterSubscribers(res.data);
      } else if (res.data?.subscribers) {
        setNewsletterSubscribers(res.data.subscribers);
      }
    } catch (err) {
      console.error('Error loading newsletter subscribers:', err);
    } finally {
      setLoadingNewsletter(false);
    }
  };

  const fetchCaseStudySubmissions = async () => {
    setLoadingCaseStudies(true);
    try {
      const res = await axios.get('/api/admin/case-study-submissions');
      if (res.data?.success) {
        setCaseStudySubmissions(res.data.submissions || []);
      }
    } catch (err) {
      console.error('Error loading case study submissions:', err);
    } finally {
      setLoadingCaseStudies(false);
    }
  };

  const handleDeleteCaseStudySubmission = async (id) => {
    try {
      const res = await axios.delete(`/api/admin/case-study-submissions/${id}`);
      if (res.data?.success) {
        message.success('Case study lead deleted');
        setCaseStudySubmissions(prev => prev.filter(c => c.id !== id));
        if (selectedCaseStudyLead && selectedCaseStudyLead.id === id) {
          setSelectedCaseStudyLead(null);
        }
      }
    } catch (err) {
      console.error('Failed to delete case study lead:', err);
      message.error('Failed to delete lead');
    }
  };

  const handleUpdateContactStatus = async (id, newStatus) => {
    try {
      const res = await axios.put(`/api/admin/contact-submissions/${id}/status`, { status: newStatus });
      if (res.data?.success) {
        message.success(`Status updated to ${newStatus}`);
        setContactSubmissions(prev => prev.map(c => c.id === id ? { ...c, status: newStatus } : c));
        if (selectedContact && selectedContact.id === id) {
          setSelectedContact(prev => ({ ...prev, status: newStatus }));
        }
      }
    } catch (err) {
      console.error('Failed to update status:', err);
      message.error('Failed to update submission status');
    }
  };

  const handleDeleteContact = async (id) => {
    try {
      const res = await axios.delete(`/api/admin/contact-submissions/${id}`);
      if (res.data?.success) {
        message.success('Submission record deleted');
        setContactSubmissions(prev => prev.filter(c => c.id !== id));
        if (selectedContact && selectedContact.id === id) {
          setSelectedContact(null);
        }
      }
    } catch (err) {
      console.error('Failed to delete contact submission:', err);
      message.error('Failed to delete submission');
    }
  };

  const handleUnsubscribeNewsletter = async (email) => {
    try {
      await axios.delete(`/api/admin/newsletter/${encodeURIComponent(email)}`);
      message.success(`Subscriber ${email} marked as unsubscribed`);
      fetchNewsletterSubscribers();
    } catch (err) {
      console.error('Error removing subscriber:', err);
      message.error('Failed to unsubscribe');
    }
  };

  const handleSubscribeNewsletter = async (email) => {
    try {
      await axios.put(`/api/admin/newsletter/${encodeURIComponent(email)}/subscribe`);
      message.success(`Subscriber ${email} re-activated and subscribed successfully`);
      fetchNewsletterSubscribers();
    } catch (err) {
      console.error('Error subscribing member:', err);
      message.error('Failed to activate subscription');
    }
  };

  const openSubscriberDetails = async (subscriberId) => {
    setSelectedSubscriber(subscriberId);
    setLoadingSubscriberDetail(true);
    setSubscriberDetailData(null);
    try {
      const res = await axios.get(`/api/admin/newsletter/${subscriberId}/details`);
      setSubscriberDetailData(res.data);
    } catch (err) {
      console.error('Error loading subscriber details:', err);
      message.error('Failed to load subscriber details');
    } finally {
      setLoadingSubscriberDetail(false);
    }
  };

  const openTableDetails = async (tableItem) => {
    setSelectedTable(tableItem);
    setLoadingDetails(true);
    setDetailSearch('');
    setDetailDateRange(tableDateFilter ? [tableDateFilter, tableDateFilter] : null);
    setDetailPage(1);
    try {
      const res = await axios.get(`/api/admin/submission-tables/${tableItem.content_id}`);
      if (res.data?.success) {
        setTableDetails({
          columns: res.data.columns || [],
          rows: res.data.rows || [],
          total: res.data.total || 0,
          content: res.data.content || null
        });
      } else {
        message.error('Failed to fetch table details');
      }
    } catch (err) {
      console.error('Error fetching table details:', err);
      message.error('Could not load records for table ' + tableItem.table_name);
    } finally {
      setLoadingDetails(false);
    }
  };

  const backToTableList = () => {
    setSelectedTable(null);
    setTableDetails({ columns: [], rows: [], total: 0, content: null });
  };

  // Unique filter options for Forms tables list
  const uniqueBuilderTypes = Array.from(new Set(tables.map(t => t.builder_type).filter(Boolean))).sort();
  const uniqueAuthors = Array.from(new Set(tables.map(t => t.author_name).filter(Boolean))).sort();

  // Filter tables list
  const filteredTables = tables.filter(t => {
    if (builderTypeFilter !== 'all' && t.builder_type !== builderTypeFilter) return false;
    if (authorFilter !== 'all' && t.author_name !== authorFilter) return false;
    if (recordsFilter === 'with_records' && !(t.total_records > 0)) return false;
    if (recordsFilter === 'empty' && (t.total_records || 0) > 0) return false;
    if (!searchTable || !searchTable.trim()) return true;
    return matchesSmartSearch(searchTable, [
      t.content_title,
      t.content_slug,
      t.display_table_name,
      t.table_code,
      t.table_name,
      t.content_id,
      t.author_name,
      t.builder_type
    ]);
  });

  // Filter rows inside active table detail view
  const filteredDetailRows = tableDetails.rows.filter(row => {
    const rowDate = row.created_at || row.submitted_at || row.updated_at;
    if (!isWithinDateRange(rowDate, detailDateRange)) return false;
    if (!detailSearch) return true;
    const q = detailSearch.toLowerCase();
    return Object.values(row).some(val =>
      val !== null && val !== undefined && String(val).toLowerCase().includes(q)
    );
  });

  // Calculate high-level KPIs
  const totalTables = tables.length;
  const totalRecordsAcrossAll = tables.reduce((acc, t) => acc + (t.total_records || 0), 0);
  const uniqueAuthorsCount = new Set(tables.map(t => t.user_id).filter(Boolean)).size;

  // Render Table Columns for List View
  const listColumns = [
    {
      title: 'Database Table',
      key: 'table_name',
      width: 220,
      render: (_, r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8,
            background: '#eef2ff', color: '#4f46e5',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, flexShrink: 0
          }}>
            <DatabaseOutlined />
          </div>
          <div>
            <span style={{
              fontFamily: 'monospace', fontWeight: 600, fontSize: 13,
              color: '#4f46e5', background: '#f5f3ff', padding: '2px 6px', borderRadius: 4
            }}>
              {r.display_table_name || r.table_name}
            </span>
            <div style={{ fontSize: 11, color: '#8c8c8c', marginTop: 2 }}>ID #{r.content_id}</div>
          </div>
        </div>
      )
    },
    {
      title: 'Associated Page / Content',
      dataIndex: 'content_title',
      key: 'content_title',
      width: 250,
      render: (v, r) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: 13, color: '#1a1a2e' }}>
            <FileTextOutlined style={{ color: '#4a7cff', marginRight: 6 }} />
            {v}
          </div>
          <div style={{ fontSize: 11, color: '#8c8c8c', marginTop: 2 }}>
            Slug: {r.content_slug || '—'}
          </div>
        </div>
      )
    },
    {
      title: 'Form Builder Type',
      dataIndex: 'builder_type',
      key: 'builder_type',
      width: 160,
      render: (v) => {
        let tagColor = 'blue';
        if (v === 'HTML Builder') tagColor = 'purple';
        if (v === 'Visual Drag-and-Drop Builder') tagColor = 'cyan';
        return <Tag color={tagColor}>{v}</Tag>;
      }
    },
    {
      title: 'Author',
      dataIndex: 'author_name',
      key: 'author_name',
      width: 160,
      render: (v) => (
        <span style={{ fontSize: 13, color: '#475569' }}>
          <UserOutlined style={{ marginRight: 6, color: '#94a3b8' }} />
          {v}
        </span>
      )
    },
    {
      title: 'Total Submissions',
      dataIndex: 'total_records',
      key: 'total_records',
      width: 150,
      render: (v) => (
        <Badge
          count={v}
          showZero
          overflowCount={99999}
          style={{ background: v > 0 ? '#10b981' : '#94a3b8', fontSize: 12, fontWeight: 700 }}
        />
      )
    },
    {
      title: 'Action',
      key: 'action',
      width: 140,
      render: (_, r) => (
        <Button
          type="primary"
          size="small"
          onClick={() => openTableDetails(r)}
          style={{ borderRadius: 6, background: '#4f46e5', borderColor: '#4f46e5', fontWeight: 600 }}
        >
          View Records
        </Button>
      )
    }
  ];

  // Dynamically generated Ant Design columns for Detail View
  const detailTableColumns = tableDetails.columns.map(col => {
    return {
      title: col.label,
      dataIndex: col.field,
      key: col.field,
      width: col.field === 'id' ? 70 : col.field.includes('created') ? 160 : 180,
      render: (val) => {
        if (val === null || val === undefined) return <span style={{ color: '#cbd5e1' }}>—</span>;

        if (col.field === 'id') {
          return <span style={{ fontWeight: 700, color: '#4f46e5' }}>#{val}</span>;
        }

        if (col.field === 'created_at' || col.field === 'updated_at') {
          return (
            <span style={{ fontSize: 12, color: '#475569' }}>
              {formatDateForCSV(val)}
            </span>
          );
        }

        return <span style={{ fontSize: 13, color: '#1e293b' }}>{String(val)}</span>;
      }
    };
  });

  const categoryColorMap = {
    general: 'blue',
    partnership: 'purple',
    media: 'cyan',
    feedback: 'green',
    issue: 'volcano',
    other: 'default'
  };

  return (
    <div style={{ padding: '24px', background: '#f8fafc', minHeight: '100vh' }}>

      {/* Top Tab Switcher */}
      {!selectedTable && (
        <div style={{ marginBottom: 24, width: '100%', overflowX: 'auto', paddingBottom: 4 }}>
          <Segmented
            size="large"
            value={activeTab}
            onChange={setActiveTab}
            style={{ minWidth: 'max-content' }}
            options={[
              {
                label: (
                  <div style={{ padding: '4px 16px', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <DatabaseOutlined style={{ color: '#4f46e5' }} />
                    Form Submission Tables ({totalTables})
                  </div>
                ),
                value: 'forms'
              },
              {
                label: (
                  <div style={{ padding: '4px 16px', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <VideoCameraOutlined style={{ color: '#ef4444' }} />
                    Webinar Registrations ({webinarRegistrations.length})
                  </div>
                ),
                value: 'webinars'
              },
              {
                label: (
                  <div style={{ padding: '4px 16px', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <MailOutlined style={{ color: '#0284c7' }} />
                    Contact Form Submissions ({contactSubmissions.length})
                  </div>
                ),
                value: 'contacts'
              },
              {
                label: (
                  <div style={{ padding: '4px 16px', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <SendOutlined style={{ color: '#10b981' }} />
                    Newsletter Subscriptions ({newsletterSubscribers.length})
                  </div>
                ),
                value: 'newsletter'
              },
              {
                label: (
                  <div style={{ padding: '4px 16px', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <FileTextOutlined style={{ color: '#0ea5e9' }} />
                    Case Study Leads ({caseStudySubmissions.length})
                  </div>
                ),
                value: 'case_studies'
              }
            ]}
          />
        </div>
      )}

      {/* VIEW 1: TABLES LIST VIEW */}
      {!selectedTable && activeTab === 'forms' && (
        <>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <DatabaseOutlined style={{ color: '#4f46e5', marginTop: 4 }} />
                <span>Form Submissions Database Tables</span>
              </h1>
              <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
                All dynamic database tables (<code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>form_submissions_&#123;content_id&#125;</code>) generated by published forms
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button icon={<ReloadOutlined />} onClick={() => fetchTables()} loading={loadingTables} style={{ borderRadius: 8 }}>
                Refresh
              </Button>
            </div>
          </div>

          {/* Stat Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
            <StatCard icon={<DatabaseOutlined />} label="Total Form Tables" value={totalTables} color="#4f46e5" />
            <StatCard icon={<TableOutlined />} label="Total Submitted Records" value={totalRecordsAcrossAll} color="#10b981" />
            <StatCard icon={<UserOutlined />} label="Content Authors" value={uniqueAuthorsCount} color="#3b82f6" />
          </div>

          {/* Search Filter Bar */}
          <div style={{
            background: '#fff', borderRadius: 12, padding: '16px 20px',
            border: '1px solid #e2e8f0', marginBottom: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flex: 1, alignItems: 'center' }}>
              <Input
                placeholder="Search table name, page title, author or form type..."
                prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                value={searchTable}
                onChange={e => setSearchTable(e.target.value)}
                allowClear
                style={{ minWidth: 220, maxWidth: 340, flex: 1, borderRadius: 8 }}
              />
              <Select
                value={builderTypeFilter}
                onChange={setBuilderTypeFilter}
                style={{ minWidth: 190 }}
                options={[
                  { value: 'all', label: 'All Builder Types' },
                  ...uniqueBuilderTypes.map(bt => ({ value: bt, label: bt }))
                ]}
              />
              <Select
                value={authorFilter}
                onChange={setAuthorFilter}
                showSearch
                optionFilterProp="label"
                style={{ minWidth: 170 }}
                options={[
                  { value: 'all', label: 'All Authors' },
                  ...uniqueAuthors.map(a => ({ value: a, label: a }))
                ]}
              />
              <Select
                value={recordsFilter}
                onChange={setRecordsFilter}
                style={{ minWidth: 160 }}
                options={[
                  { value: 'all', label: 'All Tables' },
                  { value: 'with_records', label: 'With Submissions (>0)' },
                  { value: 'empty', label: 'No Submissions (0)' }
                ]}
              />
              <DatePicker
                value={tableDateFilter}
                onChange={date => {
                  setTableDateFilter(date);
                  fetchTables(date);
                }}
                placeholder="Filter by Date"
                allowClear
              />
              {(searchTable || builderTypeFilter !== 'all' || authorFilter !== 'all' || recordsFilter !== 'all' || tableDateFilter) && (
                <Button
                  size="small"
                  onClick={() => {
                    setSearchTable('');
                    setBuilderTypeFilter('all');
                    setAuthorFilter('all');
                    setRecordsFilter('all');
                    if (tableDateFilter) {
                      setTableDateFilter(null);
                      fetchTables(null);
                    }
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
            <div style={{ fontSize: 13, color: '#64748b' }}>
              Showing <strong style={{ color: '#0f172a' }}>{filteredTables.length}</strong> of <strong style={{ color: '#0f172a' }}>{totalTables}</strong> tables
            </div>
          </div>

          {/* Tables Grid / List */}
          <div style={{
            background: '#fff', borderRadius: 12,
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            overflow: 'hidden'
          }}>
            <Table
              dataSource={filteredTables}
              columns={listColumns}
              rowKey="table_name"
              loading={loadingTables}
              scroll={{ x: 1000 }}
              pagination={{
                pageSize: 15,
                showTotal: (t, range) => `${range[0]}–${range[1]} of ${t} form tables`,
                style: { padding: '12px 20px', margin: 0 }
              }}
              size="middle"
            />
          </div>
        </>
      )}

      {/* VIEW 2: TABLE DETAIL VIEW */}
      {selectedTable && (
        <>
          {/* Top Bar with Back Button */}
          <div style={{ marginBottom: 16 }}>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={backToTableList}
              style={{ borderRadius: 8, fontWeight: 600 }}
            >
              Back to Tables
            </Button>
          </div>

          {/* Table Details Header */}
          <div style={{
            background: '#fff', borderRadius: 12, padding: '20px 24px',
            border: '1px solid #e2e8f0', marginBottom: 20,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16,
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <h1 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                  {selectedTable.content_title}
                </h1>
                <Tag color="purple" style={{ borderRadius: 4 }}>
                  {selectedTable.builder_type}
                </Tag>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13, color: '#64748b' }}>
                <span>Database Table: <code style={{ color: '#4f46e5', fontWeight: 600, background: '#f5f3ff', padding: '2px 6px', borderRadius: 4 }}>{selectedTable.table_name}</code></span>
                <span>•</span>
                <span>Content ID: #{selectedTable.content_id}</span>
                <span>•</span>
                <span>Created by: {selectedTable.author_name}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => openTableDetails(selectedTable)}
                loading={loadingDetails}
                style={{ borderRadius: 8 }}
              >
                Refresh Data
              </Button>
              <Button
                type="primary"
                icon={<FileExcelOutlined />}
                onClick={() => exportToExcel(tableDetails.columns, filteredDetailRows, selectedTable.table_name)}
                disabled={filteredDetailRows.length === 0}
                style={{ borderRadius: 8, background: '#10b981', borderColor: '#10b981', fontWeight: 600 }}
              >
                Export to Excel
              </Button>
            </div>
          </div>

          {/* Filter Bar for Detail View */}
          <div style={{
            background: '#fff', borderRadius: 12, padding: '14px 20px',
            border: '1px solid #e2e8f0', marginBottom: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
          }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <Input
                placeholder="Search within submission records..."
                prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                value={detailSearch}
                onChange={e => { setDetailSearch(e.target.value); setDetailPage(1); }}
                allowClear
                style={{ width: 300, borderRadius: 8 }}
              />
              <RangePicker
                value={detailDateRange}
                onChange={dates => { setDetailDateRange(dates); setDetailPage(1); }}
                placeholder={['From Date', 'To Date']}
                allowClear
              />
              {(detailSearch || detailDateRange) && (
                <Button
                  size="small"
                  onClick={() => {
                    setDetailSearch('');
                    setDetailDateRange(null);
                    setDetailPage(1);
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
            <div style={{ fontSize: 13, color: '#64748b' }}>
              Showing <strong style={{ color: '#0f172a' }}>{filteredDetailRows.length}</strong> of <strong style={{ color: '#0f172a' }}>{tableDetails.total}</strong> records
            </div>
          </div>

          {/* Dynamic Records Table */}
          <div style={{
            background: '#fff', borderRadius: 12,
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            overflow: 'hidden'
          }}>
            <Table
              dataSource={filteredDetailRows}
              columns={detailTableColumns}
              rowKey="id"
              loading={loadingDetails}
              scroll={{ x: 'max-content' }}
              pagination={{
                current: detailPage,
                pageSize: 20,
                total: filteredDetailRows.length,
                onChange: p => setDetailPage(p),
                showSizeChanger: false,
                showTotal: (t, range) => `${range[0]}–${range[1]} of ${t} submissions`,
                style: { padding: '12px 20px', margin: 0 }
              }}
              size="middle"
            />
          </div>
        </>
      )}

      {/* VIEW 3: WEBINAR REGISTRATIONS TAB VIEW */}
      {!selectedTable && activeTab === 'webinars' && (() => {
        const filteredWebinarRegs = webinarRegistrations.filter(r => {
          if (webinarFilterId && r.webinar_id !== webinarFilterId) return false;
          if (webinarPlatformFilter !== 'all' && r.platform !== webinarPlatformFilter) return false;
          if (webinarCompanyFilter !== 'all' && r.company_name !== webinarCompanyFilter) return false;
          if (!isWithinDateRange(r.registered_at, webinarDateRange)) return false;
          if (!webinarSearch) return true;
          const q = webinarSearch.toLowerCase();
          return (
            (r.first_name && r.first_name.toLowerCase().includes(q)) ||
            (r.last_name && r.last_name.toLowerCase().includes(q)) ||
            (r.email && r.email.toLowerCase().includes(q)) ||
            (r.company_name && r.company_name.toLowerCase().includes(q)) ||
            (r.job_title && r.job_title.toLowerCase().includes(q)) ||
            (r.webinar_title && r.webinar_title.toLowerCase().includes(q))
          );
        });

        const uniqueWebinars = Array.from(new Set(webinarRegistrations.map(r => r.webinar_id))).map(id => {
          const match = webinarRegistrations.find(r => r.webinar_id === id);
          return { id, title: match?.webinar_title || `Webinar #${id}` };
        });
        const uniquePlatforms = Array.from(new Set(webinarRegistrations.map(r => r.platform).filter(Boolean))).sort();
        const uniqueCompanies = Array.from(new Set(webinarRegistrations.map(r => r.company_name).filter(Boolean))).sort();

        const webinarColumns = [
          {
            title: 'Webinar Title',
            dataIndex: 'webinar_title',
            key: 'webinar_title',
            width: 240,
            render: (v, r) => (
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{v || 'Untitled Webinar'}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                  {r.platform && <Tag color="blue" style={{ fontSize: 10 }}>{r.platform}</Tag>}
                  {r.webinar_date && (
                    <span style={{ fontSize: 11, color: '#64748b' }}>
                      <CalendarOutlined style={{ marginRight: 4 }} />
                      {formatDateForDisplay(r.webinar_date, DATE_FORMATS.DATE_TIME)}
                    </span>
                  )}
                </div>
              </div>
            )
          },
          {
            title: 'Attendee Name',
            key: 'name',
            width: 180,
            render: (_, r) => (
              <div style={{ fontWeight: 600, color: '#1e293b' }}>
                <UserOutlined style={{ marginRight: 6, color: '#3b82f6' }} />
                {r.first_name} {r.last_name}
              </div>
            )
          },
          {
            title: 'Work Email',
            dataIndex: 'email',
            key: 'email',
            width: 220,
            render: (v) => <a href={`mailto:${v}`} style={{ color: '#2563eb', fontWeight: 500 }}>{v}</a>
          },
          {
            title: 'Job Title',
            dataIndex: 'job_title',
            key: 'job_title',
            width: 160,
            render: (v) => v ? <span><IdcardOutlined style={{ color: '#8b5cf6', marginRight: 4 }} />{v}</span> : <span style={{ color: '#cbd5e1' }}>—</span>
          },
          {
            title: 'Company',
            dataIndex: 'company_name',
            key: 'company_name',
            width: 160,
            render: (v) => v ? <span><BankOutlined style={{ color: '#059669', marginRight: 4 }} />{v}</span> : <span style={{ color: '#cbd5e1' }}>—</span>
          },
          {
            title: 'Contact Phone',
            dataIndex: 'contact_number',
            key: 'contact_number',
            width: 150,
            render: (v) => v ? <span><PhoneOutlined style={{ color: '#d97706', marginRight: 4 }} />{v}</span> : <span style={{ color: '#cbd5e1' }}>—</span>
          },
          {
            title: 'Registered At',
            dataIndex: 'registered_at',
            key: 'registered_at',
            width: 160,
            render: (v) => <span style={{ fontSize: 12, color: '#64748b' }}>{formatDateForDisplay(v, 'YYYY-MM-DD HH:mm')}</span>
          }
        ];

        return (
          <>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UsergroupAddOutlined style={{ color: '#ef4444' }} />
                  Live Webinar Registrations Database
                </h1>
                <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
                  All attendee registrations recorded across live webinars in database table (<code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>webinar_registrations</code>)
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button
                  icon={<FileExcelOutlined />}
                  type="primary"
                  onClick={() => exportToExcel([
                    { field: 'webinar_title', title: 'Webinar Title' },
                    { field: 'first_name', title: 'First Name' },
                    { field: 'last_name', title: 'Surname / Last Name' },
                    { field: 'email', title: 'Email' },
                    { field: 'job_title', title: 'Job Title' },
                    { field: 'company_name', title: 'Company Name' },
                    { field: 'contact_number', title: 'Contact Phone' },
                    { field: 'registered_at', title: 'Registered Date' }
                  ], filteredWebinarRegs, 'webinar_registrations')}
                  style={{ background: '#10b981', borderColor: '#10b981', borderRadius: 8 }}
                >
                  Export Registrations to Excel
                </Button>
                <Button icon={<ReloadOutlined />} onClick={fetchWebinarRegistrations} loading={loadingWebinarRegs} style={{ borderRadius: 8 }}>
                  Refresh
                </Button>
              </div>
            </div>

            {/* Stat Cards */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
              <StatCard icon={<UsergroupAddOutlined />} label="Total Attendee Registrations" value={webinarRegistrations.length} color="#ef4444" />
              <StatCard icon={<VideoCameraOutlined />} label="Unique Webinars Registered" value={uniqueWebinars.length} color="#3b82f6" />
              <StatCard icon={<CalendarOutlined />} label="Registrations Today" value={webinarRegistrations.filter(r => moment(r.registered_at).isSame(moment(), 'day')).length} color="#10b981" />
            </div>

            {/* Search & Filter Bar */}
            <div style={{
              background: '#fff', borderRadius: 12, padding: '16px 20px',
              border: '1px solid #e2e8f0', marginBottom: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flex: 1, alignItems: 'center' }}>
                <Input
                  placeholder="Search registrant name, email, company, job title..."
                  prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                  value={webinarSearch}
                  onChange={e => setWebinarSearch(e.target.value)}
                  allowClear
                  style={{ width: 280, borderRadius: 8 }}
                />
                <Select
                  placeholder="Filter by Webinar"
                  allowClear
                  showSearch
                  optionFilterProp="children"
                  style={{ width: 230 }}
                  value={webinarFilterId}
                  onChange={setWebinarFilterId}
                >
                  {uniqueWebinars.map(w => (
                    <Select.Option key={w.id} value={w.id}>{w.title}</Select.Option>
                  ))}
                </Select>
                <Select
                  value={webinarPlatformFilter}
                  onChange={setWebinarPlatformFilter}
                  style={{ width: 150 }}
                  options={[
                    { value: 'all', label: 'All Platforms' },
                    ...uniquePlatforms.map(p => ({ value: p, label: p }))
                  ]}
                />
                <Select
                  value={webinarCompanyFilter}
                  onChange={setWebinarCompanyFilter}
                  showSearch
                  optionFilterProp="label"
                  style={{ width: 180 }}
                  options={[
                    { value: 'all', label: 'All Companies' },
                    ...uniqueCompanies.map(c => ({ value: c, label: c }))
                  ]}
                />
                <RangePicker
                  value={webinarDateRange}
                  onChange={setWebinarDateRange}
                  placeholder={['Registered From', 'To']}
                  allowClear
                />
                {(webinarSearch || webinarFilterId || webinarPlatformFilter !== 'all' || webinarCompanyFilter !== 'all' || webinarDateRange) && (
                  <Button
                    size="small"
                    onClick={() => {
                      setWebinarSearch('');
                      setWebinarFilterId(null);
                      setWebinarPlatformFilter('all');
                      setWebinarCompanyFilter('all');
                      setWebinarDateRange(null);
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                Showing <strong style={{ color: '#0f172a' }}>{filteredWebinarRegs.length}</strong> of <strong style={{ color: '#0f172a' }}>{webinarRegistrations.length}</strong> registrations
              </div>
            </div>

            {/* Registrations Table */}
            <div style={{
              background: '#fff', borderRadius: 12,
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              overflow: 'hidden'
            }}>
              <Table
                dataSource={filteredWebinarRegs}
                columns={webinarColumns}
                rowKey="id"
                loading={loadingWebinarRegs}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                scroll={{ x: 1100 }}
              />
            </div>
          </>
        );
      })()}

      {/* VIEW 4: CONTACT FORM SUBMISSIONS TAB VIEW */}
      {!selectedTable && activeTab === 'contacts' && (() => {
        const filteredContacts = contactSubmissions.filter(c => {
          if (contactCategoryFilter && contactCategoryFilter !== 'all' && c.inquiry_category !== contactCategoryFilter) return false;
          if (contactStatusFilter && contactStatusFilter !== 'all' && c.status !== contactStatusFilter) return false;
          if (!isWithinDateRange(c.created_at, contactDateRange)) return false;
          if (!contactSearch) return true;
          const q = contactSearch.toLowerCase();
          return (
            (c.full_name && c.full_name.toLowerCase().includes(q)) ||
            (c.email && c.email.toLowerCase().includes(q)) ||
            (c.company && c.company.toLowerCase().includes(q)) ||
            (c.subject && c.subject.toLowerCase().includes(q)) ||
            (c.message && c.message.toLowerCase().includes(q))
          );
        });

        const contactColumns = [
          {
            title: 'Sender',
            key: 'sender',
            width: 220,
            render: (_, r) => (
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <UserOutlined style={{ color: '#0284c7' }} />
                  {r.full_name}
                </div>
                <div style={{ marginTop: 3 }}>
                  <a href={`mailto:${r.email}`} style={{ color: '#0284c7', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MailOutlined style={{ fontSize: 11 }} /> {r.email}
                  </a>
                </div>
              </div>
            )
          },
          {
            title: 'Company',
            dataIndex: 'company',
            key: 'company',
            width: 170,
            render: (v) => v ? (
              <span style={{ fontSize: 13, color: '#334155' }}>
                <BankOutlined style={{ color: '#059669', marginRight: 6 }} />
                {v}
              </span>
            ) : <span style={{ color: '#cbd5e1' }}>—</span>
          },
          {
            title: 'Category',
            dataIndex: 'inquiry_category',
            key: 'inquiry_category',
            width: 140,
            render: (v) => (
              <Tag color={categoryColorMap[v] || 'default'} style={{ textTransform: 'capitalize', fontWeight: 600, borderRadius: 4, padding: '2px 8px' }}>
                {v || 'general'}
              </Tag>
            )
          },
          {
            title: 'Subject & Message',
            key: 'subject_message',
            width: 280,
            render: (_, r) => (
              <div style={{ cursor: 'pointer' }} onClick={() => setSelectedContact(r)}>
                <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {r.subject || '(No Subject)'}
                </div>
                <div style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }}>
                  {r.message}
                </div>
              </div>
            )
          },
          {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 140,
            render: (v, r) => (
              <Select
                size="small"
                value={v || 'pending'}
                onChange={(newVal) => handleUpdateContactStatus(r.id, newVal)}
                style={{ width: 125 }}
                options={[
                  { value: 'pending', label: <Tag color="gold" style={{ margin: 0, fontSize: 11 }}>Pending</Tag> },
                  { value: 'in_progress', label: <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>In Progress</Tag> },
                  { value: 'resolved', label: <Tag color="green" style={{ margin: 0, fontSize: 11 }}>Resolved</Tag> },
                  { value: 'closed', label: <Tag color="default" style={{ margin: 0, fontSize: 11 }}>Closed</Tag> }
                ]}
              />
            )
          },
          {
            title: 'Submitted At',
            dataIndex: 'created_at',
            key: 'created_at',
            width: 160,
            render: (v) => <span style={{ fontSize: 12, color: '#64748b' }}>{formatDateForDisplay(v, 'YYYY-MM-DD HH:mm')}</span>
          },
          {
            title: 'Action',
            key: 'action',
            width: 110,
            render: (_, r) => (
              <Space size="small">
                <Tooltip title="View Full Message">
                  <Button
                    type="primary"
                    ghost
                    size="small"
                    icon={<EyeOutlined />}
                    onClick={() => setSelectedContact(r)}
                    style={{ borderRadius: 6 }}
                  />
                </Tooltip>
                <Popconfirm
                  title="Delete Contact Enquiry"
                  description="Are you sure you want to delete this enquiry record?"
                  onConfirm={() => handleDeleteContact(r.id)}
                  okText="Yes"
                  cancelText="No"
                  okButtonProps={{ danger: true }}
                >
                  <Tooltip title="Delete">
                    <Button
                      type="text"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                    />
                  </Tooltip>
                </Popconfirm>
              </Space>
            )
          }
        ];

        return (
          <>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MailOutlined style={{ color: '#0284c7' }} />
                  Contact Us Form Submissions
                </h1>
                <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
                  All enquiries, feedback and messages received through website Contact Us form in database table (<code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>contact_submissions</code>)
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button
                  icon={<FileExcelOutlined />}
                  type="primary"
                  onClick={() => exportToExcel([
                    { field: 'id', title: 'ID' },
                    { field: 'full_name', title: 'Full Name' },
                    { field: 'email', title: 'Email Address' },
                    { field: 'company', title: 'Company Name' },
                    { field: 'inquiry_category', title: 'Category' },
                    { field: 'subject', title: 'Subject' },
                    { field: 'message', title: 'Message' },
                    { field: 'status', title: 'Status' },
                    { field: 'created_at', title: 'Submitted At' },
                    { field: 'ip_address', title: 'IP Address' }
                  ], filteredContacts, 'contact_submissions')}
                  style={{ background: '#10b981', borderColor: '#10b981', borderRadius: 8 }}
                >
                  Export Enquiries to Excel
                </Button>
                <Button icon={<ReloadOutlined />} onClick={fetchContactSubmissions} loading={loadingContacts} style={{ borderRadius: 8 }}>
                  Refresh
                </Button>
              </div>
            </div>

            {/* Stat Cards */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
              <StatCard icon={<MailOutlined />} label="Total Enquiries" value={contactSubmissions.length} color="#0284c7" />
              <StatCard icon={<ClockCircleOutlined />} label="Pending Review" value={contactSubmissions.filter(c => c.status === 'pending').length} color="#f59e0b" />
              <StatCard icon={<CheckCircleOutlined />} label="Resolved / Closed" value={contactSubmissions.filter(c => c.status === 'resolved' || c.status === 'closed').length} color="#10b981" />
              <StatCard icon={<CalendarOutlined />} label="Enquiries Today" value={contactSubmissions.filter(c => moment(c.created_at).isSame(moment(), 'day')).length} color="#8b5cf6" />
            </div>

            {/* Search & Filter Bar */}
            <div style={{
              background: '#fff', borderRadius: 12, padding: '16px 20px',
              border: '1px solid #e2e8f0', marginBottom: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flex: 1 }}>
                <Input
                  placeholder="Search sender name, email, company, subject, message..."
                  prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                  value={contactSearch}
                  onChange={e => setContactSearch(e.target.value)}
                  allowClear
                  style={{ width: 340, borderRadius: 8 }}
                />
                <Select
                  value={contactCategoryFilter}
                  onChange={setContactCategoryFilter}
                  style={{ width: 170 }}
                  options={[
                    { value: 'all', label: 'All Categories' },
                    { value: 'general', label: 'General Enquiry' },
                    { value: 'partnership', label: 'Partnership' },
                    { value: 'media', label: 'Media & Press' },
                    { value: 'feedback', label: 'Feedback' },
                    { value: 'issue', label: 'Technical Issue' },
                    { value: 'other', label: 'Other' }
                  ]}
                />
                <Select
                  value={contactStatusFilter}
                  onChange={setContactStatusFilter}
                  style={{ width: 150 }}
                  options={[
                    { value: 'all', label: 'All Statuses' },
                    { value: 'pending', label: 'Pending' },
                    { value: 'in_progress', label: 'In Progress' },
                    { value: 'resolved', label: 'Resolved' },
                    { value: 'closed', label: 'Closed' }
                  ]}
                />
                <RangePicker
                  value={contactDateRange}
                  onChange={setContactDateRange}
                  placeholder={['Submitted From', 'To']}
                  allowClear
                />
                {(contactSearch || contactCategoryFilter !== 'all' || contactStatusFilter !== 'all' || contactDateRange) && (
                  <Button
                    size="small"
                    onClick={() => {
                      setContactSearch('');
                      setContactCategoryFilter('all');
                      setContactStatusFilter('all');
                      setContactDateRange(null);
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                Showing <strong style={{ color: '#0f172a' }}>{filteredContacts.length}</strong> of <strong style={{ color: '#0f172a' }}>{contactSubmissions.length}</strong> enquiries
              </div>
            </div>

            {/* Contact Submissions Table */}
            <div style={{
              background: '#fff', borderRadius: 12,
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              overflow: 'hidden'
            }}>
              <Table
                dataSource={filteredContacts}
                columns={contactColumns}
                rowKey="id"
                loading={loadingContacts}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                scroll={{ x: 1100 }}
              />
            </div>
          </>
        );
      })()}

      {/* VIEW 5: NEWSLETTER SUBSCRIPTIONS TAB VIEW */}
      {!selectedTable && activeTab === 'newsletter' && (() => {
        const filteredNewsletter = newsletterSubscribers.filter(s => {
          if (newsletterStatusFilter === 'active' && !s.is_active) return false;
          if (newsletterStatusFilter === 'inactive' && s.is_active) return false;
          if (!isWithinDateRange(s.created_at, newsletterDateRange)) return false;
          if (!newsletterSearch) return true;
          const q = newsletterSearch.toLowerCase();
          return (
            (s.email && s.email.toLowerCase().includes(q)) ||
            (s.name && s.name.toLowerCase().includes(q))
          );
        });

        const activeCount = newsletterSubscribers.filter(s => s.is_active).length;
        const inactiveCount = newsletterSubscribers.filter(s => !s.is_active).length;
        const thisMonthCount = newsletterSubscribers.filter(s => moment(s.created_at).isSame(moment(), 'month')).length;

        const newsletterColumns = [
          {
            title: 'Subscriber Name',
            dataIndex: 'name',
            key: 'name',
            width: 170,
            render: (v) => <span style={{ fontWeight: 600, color: '#0f172a' }}>{v || '—'}</span>
          },
          {
            title: 'Subscriber Email',
            dataIndex: 'email',
            key: 'email',
            width: 250,
            render: (v) => (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 34, height: 34, borderRadius: 8,
                  background: '#ecfdf5', color: '#10b981',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, flexShrink: 0
                }}>
                  <MailOutlined />
                </div>
                <div>
                  <a href={`mailto:${v}`} style={{ color: '#0f172a', fontWeight: 600, fontSize: 13 }}>
                    {v}
                  </a>
                </div>
              </div>
            )
          },
          {
            title: 'Source',
            dataIndex: 'last_active_source',
            key: 'last_active_source',
            width: 140,
            render: (v) => {
              const colorMap = {
                homepage: 'blue',
                footer: 'cyan',
                content_detail: 'purple',
                technology_page: 'geekblue',
                industry_page: 'green',
                articles: 'orange',
                whitepapers: 'magenta',
                case_studies: 'gold'
              };
              return (
                <Tag color={colorMap[v] || 'default'} style={{ borderRadius: 6, textTransform: 'capitalize' }}>
                  {v ? v.replace(/_/g, ' ') : 'General'}
                </Tag>
              );
            }
          },
          {
            title: 'Topic Interests',
            dataIndex: 'active_interests',
            key: 'active_interests',
            width: 220,
            render: (v) => {
              if (!v) return <Tag color="default">General / All</Tag>;
              const list = v.split(',').map(s => s.trim()).filter(Boolean);
              return (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 220 }}>
                  {list.slice(0, 3).map((item, idx) => {
                    const [type, val] = item.split(':');
                    return (
                      <Tag key={idx} color={type === 'industry' ? 'green' : (type === 'technology' ? 'blue' : 'orange')} style={{ fontSize: 11, borderRadius: 4, margin: 0 }}>
                        {val || type}
                      </Tag>
                    );
                  })}
                  {list.length > 3 && (
                    <Tag style={{ fontSize: 11, borderRadius: 4, margin: 0 }}>+{list.length - 3} more</Tag>
                  )}
                </div>
              );
            }
          },
          {
            title: 'Status',
            dataIndex: 'is_active',
            key: 'is_active',
            width: 140,
            render: (v) => v ? (
              <Tag color="green" style={{ borderRadius: 6, fontWeight: 700, padding: '3px 10px', fontSize: 12 }}>
                <CheckCircleOutlined style={{ marginRight: 4 }} /> Active
              </Tag>
            ) : (
              <Tag color="red" style={{ borderRadius: 6, fontWeight: 700, padding: '3px 10px', fontSize: 12 }}>
                <CloseCircleOutlined style={{ marginRight: 4 }} /> Unsubscribed
              </Tag>
            )
          },
          {
            title: 'Subscribed Date',
            dataIndex: 'created_at',
            key: 'created_at',
            width: 170,
            render: (v) => <span style={{ fontSize: 13, color: '#334155' }}>{formatDateForDisplay(v, 'YYYY-MM-DD HH:mm')}</span>
          },
          {
            title: 'Unsubscribed Date',
            dataIndex: 'unsubscribed_at',
            key: 'unsubscribed_at',
            width: 170,
            render: (v) => v ? (
              <span style={{ fontSize: 13, color: '#ef4444' }}>{formatDateForDisplay(v, 'YYYY-MM-DD HH:mm')}</span>
            ) : <span style={{ color: '#cbd5e1' }}>—</span>
          },
          {
            title: 'Unsubscribe Reason',
            dataIndex: 'unsubscribe_reason',
            key: 'unsubscribe_reason',
            width: 260,
            render: (v) => v ? (
              <span style={{ fontSize: 12, color: '#475569', fontStyle: 'italic', wordBreak: 'break-word', display: 'block', maxWidth: 260 }}>
                {v}
              </span>
            ) : <span style={{ color: '#cbd5e1' }}>—</span>
          },
          {
            title: 'Action',
            key: 'action',
            width: 180,
            render: (_, r) => (
              <Space size="middle">
                <Button
                  size="small"
                  icon={<EyeOutlined />}
                  onClick={() => openSubscriberDetails(r.id)}
                  style={{ borderRadius: 6, fontSize: 12 }}
                >
                  Details
                </Button>
                {r.is_active ? (
                  <Popconfirm
                    title="Unsubscribe Member"
                    description={`Are you sure you want to unsubscribe ${r.email}?`}
                    onConfirm={() => handleUnsubscribeNewsletter(r.email)}
                    okText="Unsubscribe"
                    cancelText="Cancel"
                    okButtonProps={{ danger: true }}
                  >
                    <Button type="link" danger size="small" style={{ fontWeight: 600, padding: 0 }}>
                      Unsubscribe
                    </Button>
                  </Popconfirm>
                ) : (
                  <Popconfirm
                    title="Re-activate Subscription"
                    description={`Re-subscribe ${r.email} to newsletter list?`}
                    onConfirm={() => handleSubscribeNewsletter(r.email)}
                    okText="Subscribe"
                    cancelText="Cancel"
                  >
                    <Button type="link" size="small" style={{ color: '#10b981', fontWeight: 700, padding: 0 }}>
                      Subscribe
                    </Button>
                  </Popconfirm>
                )}
              </Space>
            )
          }
        ];

        return (
          <>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <SendOutlined style={{ color: '#10b981' }} />
                  Newsletter Subscriptions Database
                </h1>
                <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
                  All website readers and visitors subscribed to newsletters in database table (<code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>newsletter_subscribers</code>)
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button
                  icon={<FileExcelOutlined />}
                  type="primary"
                  onClick={() => exportToExcel([
                    { field: 'id', title: 'ID' },
                    { field: 'email', title: 'Subscriber Email' },
                    { field: 'is_active', title: 'Is Active (1/0)' },
                    { field: 'created_at', title: 'Subscribed Date' },
                    { field: 'unsubscribed_at', title: 'Unsubscribed Date' }
                  ], filteredNewsletter, 'newsletter_subscribers')}
                  style={{ background: '#10b981', borderColor: '#10b981', borderRadius: 8 }}
                >
                  Export Subscribers to Excel
                </Button>
                <Button icon={<ReloadOutlined />} onClick={fetchNewsletterSubscribers} loading={loadingNewsletter} style={{ borderRadius: 8 }}>
                  Refresh
                </Button>
              </div>
            </div>

            {/* Stat Cards */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
              <StatCard icon={<SendOutlined />} label="Total Subscribers" value={newsletterSubscribers.length} color="#10b981" />
              <StatCard icon={<CheckCircleOutlined />} label="Active Subscribers" value={activeCount} color="#059669" />
              <StatCard icon={<CloseCircleOutlined />} label="Unsubscribed" value={inactiveCount} color="#ef4444" />
              <StatCard icon={<CalendarOutlined />} label="Joined This Month" value={thisMonthCount} color="#6366f1" />
            </div>

            {/* Search & Filter Bar */}
            <div style={{
              background: '#fff', borderRadius: 12, padding: '16px 20px',
              border: '1px solid #e2e8f0', marginBottom: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flex: 1, alignItems: 'center' }}>
                <Input
                  placeholder="Search subscriber name or email..."
                  prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                  value={newsletterSearch}
                  onChange={e => setNewsletterSearch(e.target.value)}
                  allowClear
                  style={{ width: 300, borderRadius: 8 }}
                />
                <Select
                  value={newsletterStatusFilter}
                  onChange={setNewsletterStatusFilter}
                  style={{ width: 170 }}
                  options={[
                    { value: 'all', label: 'All Subscribers' },
                    { value: 'active', label: 'Active Only' },
                    { value: 'inactive', label: 'Unsubscribed Only' }
                  ]}
                />
                <RangePicker
                  value={newsletterDateRange}
                  onChange={setNewsletterDateRange}
                  placeholder={['Subscribed From', 'To']}
                  allowClear
                />
                {(newsletterSearch || newsletterStatusFilter !== 'all' || newsletterDateRange) && (
                  <Button
                    size="small"
                    onClick={() => {
                      setNewsletterSearch('');
                      setNewsletterStatusFilter('all');
                      setNewsletterDateRange(null);
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                Showing <strong style={{ color: '#0f172a' }}>{filteredNewsletter.length}</strong> of <strong style={{ color: '#0f172a' }}>{newsletterSubscribers.length}</strong> subscribers
              </div>
            </div>

            {/* Newsletter Table */}
            <div style={{
              background: '#fff', borderRadius: 12,
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              overflow: 'hidden'
            }}>
              <Table
                dataSource={filteredNewsletter}
                columns={newsletterColumns}
                rowKey="id"
                loading={loadingNewsletter}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                scroll={{ x: 1000 }}
              />
            </div>
          </>
        );
      })()}

      {/* VIEW 5: CASE STUDY SUBMISSIONS TAB VIEW */}
      {!selectedTable && activeTab === 'case_studies' && (() => {
        const uniqueCaseStudyAssets = Array.from(new Set(caseStudySubmissions.map(c => c.content_id).filter(Boolean))).map(id => {
          const match = caseStudySubmissions.find(c => c.content_id === id);
          return { id: String(id), title: match?.case_study_title || `Case Study #${id}` };
        });

        const filteredCaseStudies = caseStudySubmissions.filter(item => {
          if (caseStudyAssetFilter !== 'all' && String(item.content_id) !== caseStudyAssetFilter) return false;
          if (caseStudyPdfFilter === 'with_pdf' && !item.case_study_pdf) return false;
          if (caseStudyPdfFilter === 'without_pdf' && item.case_study_pdf) return false;
          if (!isWithinDateRange(item.created_at, caseStudyDateRange)) return false;
          if (!caseStudySearch) return true;
          const q = caseStudySearch.toLowerCase();
          return (
            (item.name && item.name.toLowerCase().includes(q)) ||
            (item.email && item.email.toLowerCase().includes(q)) ||
            (item.country_code && item.country_code.toLowerCase().includes(q)) ||
            (item.contact && item.contact.toLowerCase().includes(q)) ||
            (item.case_study_title && item.case_study_title.toLowerCase().includes(q)) ||
            (item.case_study_slug && item.case_study_slug.toLowerCase().includes(q))
          );
        });

        const uniqueCaseStudies = new Set(caseStudySubmissions.map(c => c.content_id).filter(Boolean)).size;
        const todayLeadsCount = caseStudySubmissions.filter(c => moment(c.created_at).isSame(moment(), 'day')).length;
        const thisMonthLeadsCount = caseStudySubmissions.filter(c => moment(c.created_at).isSame(moment(), 'month')).length;

        const caseStudyColumns = [
          {
            title: 'Lead Name & Email',
            key: 'lead',
            width: 250,
            render: (_, r) => (
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <UserOutlined style={{ color: '#0ea5e9' }} />
                  {r.name || 'Anonymous Lead'}
                </div>
                <div style={{ marginTop: 2 }}>
                  <a href={`mailto:${r.email}`} style={{ color: '#0284c7', fontSize: 12 }}>
                    <MailOutlined style={{ marginRight: 4 }} />
                    {r.email}
                  </a>
                </div>
              </div>
            )
          },
          {
            title: 'Phone / Contact',
            key: 'contact',
            width: 190,
            render: (_, r) => {
              const fullPhone = formatDisplayPhone(r.country_code, r.contact);
              return fullPhone ? (
                <span style={{ fontSize: 13, color: '#334155', display: 'flex', alignItems: 'center' }}>
                  <PhoneOutlined style={{ marginRight: 6, color: '#10b981' }} />
                  <a href={`tel:${fullPhone.replace(/\s+/g, '')}`} style={{ color: '#0f172a', fontWeight: 600 }}>
                    {fullPhone}
                  </a>
                </span>
              ) : <span style={{ color: '#cbd5e1' }}>—</span>;
            }
          },
          {
            title: 'Case Study Asset',
            key: 'asset',
            width: 300,
            render: (_, r) => (
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>
                  {r.case_study_slug ? (
                    <a
                      href={`/case-study/${r.case_study_slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#4f46e5', textDecoration: 'none' }}
                    >
                      {r.case_study_title || `Case Study #${r.content_id}`}
                    </a>
                  ) : (
                    r.case_study_title || `Case Study #${r.content_id}`
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 4, alignItems: 'center' }}>
                  <Tag color="cyan" style={{ fontSize: 11, borderRadius: 4 }}>ID: #{r.content_id}</Tag>
                  {r.case_study_pdf && (
                    <a
                      href={r.case_study_pdf.startsWith('http') ? r.case_study_pdf : `/api/public/download-case-study/${r.case_study_slug || r.content_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: 11, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}
                    >
                      <FileTextOutlined /> PDF Attached
                    </a>
                  )}
                </div>
              </div>
            )
          },
          {
            title: 'Submission Date',
            dataIndex: 'created_at',
            key: 'created_at',
            width: 180,
            render: (v) => (
              <span style={{ fontSize: 13, color: '#475569' }}>
                <ClockCircleOutlined style={{ marginRight: 6, color: '#94a3b8' }} />
                {formatDateForDisplay(v, DATE_FORMATS.DATE_TIME)}
              </span>
            )
          },
          {
            title: 'IP & Device',
            key: 'ip_agent',
            width: 180,
            render: (_, r) => (
              <div style={{ fontSize: 12, color: '#64748b' }}>
                <div><GlobalOutlined style={{ marginRight: 4 }} />{r.ip_address || '—'}</div>
                {r.user_agent && (
                  <Tooltip title={r.user_agent}>
                    <div style={{
                      maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap', fontSize: 11, color: '#94a3b8', cursor: 'pointer'
                    }}>
                      {r.user_agent}
                    </div>
                  </Tooltip>
                )}
              </div>
            )
          },
          {
            title: 'Actions',
            key: 'actions',
            width: 120,
            render: (_, r) => (
              <Space>
                <Tooltip title="View Lead Details">
                  <Button
                    size="small"
                    icon={<EyeOutlined />}
                    onClick={() => setSelectedCaseStudyLead(r)}
                    style={{ borderRadius: 6 }}
                  />
                </Tooltip>
                <Popconfirm
                  title="Delete Lead"
                  description="Are you sure you want to permanently delete this case study lead?"
                  onConfirm={() => handleDeleteCaseStudySubmission(r.id)}
                  okText="Delete"
                  cancelText="Cancel"
                  okButtonProps={{ danger: true }}
                >
                  <Tooltip title="Delete Lead">
                    <Button
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      style={{ borderRadius: 6 }}
                    />
                  </Tooltip>
                </Popconfirm>
              </Space>
            )
          }
        ];

        return (
          <>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileTextOutlined style={{ color: '#0ea5e9' }} />
                  Case Study Gated Submissions & Leads
                </h1>
                <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
                  All gated form submissions and download inquiries captured from Case Studies (database table: <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>case_study_submissions</code>)
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button
                  icon={<FileExcelOutlined />}
                  type="primary"
                  onClick={() => exportToExcel([
                    { field: 'id', title: 'Lead ID' },
                    { field: 'name', title: 'Lead Name' },
                    { field: 'email', title: 'Work Email' },
                    { field: 'country_code', title: 'Country Code' },
                    { field: 'contact', title: 'Phone / Contact' },
                    { field: 'case_study_title', title: 'Case Study Title' },
                    { field: 'content_id', title: 'Case Study ID' },
                    { field: 'ip_address', title: 'IP Address' },
                    { field: 'user_agent', title: 'Browser User Agent' },
                    { field: 'created_at', title: 'Submission Date' }
                  ], filteredCaseStudies.map(r => ({
                    ...r,
                    contact: formatDisplayPhone(r.country_code, r.contact)
                  })), 'case_study_leads')}
                  style={{ background: '#0ea5e9', borderColor: '#0ea5e9', borderRadius: 8 }}
                >
                  Export Leads to Excel
                </Button>
                <Button icon={<ReloadOutlined />} onClick={fetchCaseStudySubmissions} loading={loadingCaseStudies} style={{ borderRadius: 8 }}>
                  Refresh
                </Button>
              </div>
            </div>

            {/* Stat Cards */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
              <StatCard icon={<FileTextOutlined />} label="Total Case Study Leads" value={caseStudySubmissions.length} color="#0ea5e9" />
              <StatCard icon={<TableOutlined />} label="Gated Case Studies" value={uniqueCaseStudies} color="#8b5cf6" />
              <StatCard icon={<ClockCircleOutlined />} label="Leads Today" value={todayLeadsCount} color="#10b981" />
              <StatCard icon={<CalendarOutlined />} label="Leads This Month" value={thisMonthLeadsCount} color="#f59e0b" />
            </div>

            {/* Search & Filter Bar */}
            <div style={{
              background: '#fff', borderRadius: 12, padding: '16px 20px',
              border: '1px solid #e2e8f0', marginBottom: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flex: 1, alignItems: 'center' }}>
                <Input
                  placeholder="Search by lead name, work email, phone number, or case study..."
                  prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                  value={caseStudySearch}
                  onChange={e => setCaseStudySearch(e.target.value)}
                  allowClear
                  style={{ width: 320, borderRadius: 8 }}
                />
                <Select
                  value={caseStudyAssetFilter}
                  onChange={setCaseStudyAssetFilter}
                  showSearch
                  optionFilterProp="label"
                  style={{ width: 240 }}
                  options={[
                    { value: 'all', label: 'All Case Studies' },
                    ...uniqueCaseStudyAssets.map(cs => ({ value: cs.id, label: cs.title }))
                  ]}
                />
                <Select
                  value={caseStudyPdfFilter}
                  onChange={setCaseStudyPdfFilter}
                  style={{ width: 160 }}
                  options={[
                    { value: 'all', label: 'All Assets' },
                    { value: 'with_pdf', label: 'PDF Attached' },
                    { value: 'without_pdf', label: 'No PDF' }
                  ]}
                />
                <RangePicker
                  value={caseStudyDateRange}
                  onChange={setCaseStudyDateRange}
                  placeholder={['Submitted From', 'To']}
                  allowClear
                />
                {(caseStudySearch || caseStudyAssetFilter !== 'all' || caseStudyPdfFilter !== 'all' || caseStudyDateRange) && (
                  <Button
                    size="small"
                    onClick={() => {
                      setCaseStudySearch('');
                      setCaseStudyAssetFilter('all');
                      setCaseStudyPdfFilter('all');
                      setCaseStudyDateRange(null);
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                Showing <strong style={{ color: '#0f172a' }}>{filteredCaseStudies.length}</strong> of <strong style={{ color: '#0f172a' }}>{caseStudySubmissions.length}</strong> leads
              </div>
            </div>

            {/* Table */}
            <div style={{
              background: '#fff', borderRadius: 12,
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              overflow: 'hidden'
            }}>
              <Table
                dataSource={filteredCaseStudies}
                columns={caseStudyColumns}
                rowKey="id"
                loading={loadingCaseStudies}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                scroll={{ x: 1000 }}
              />
            </div>
          </>
        );
      })()}

      {/* DETAIL MODAL FOR CONTACT ENQUIRY */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 17, fontWeight: 700 }}>
            <MailOutlined style={{ color: '#0284c7' }} />
            <span>Contact Enquiry Details #{selectedContact?.id}</span>
          </div>
        }
        open={!!selectedContact}
        onCancel={() => setSelectedContact(null)}
        footer={[
          <Button key="close" onClick={() => setSelectedContact(null)} style={{ borderRadius: 8 }}>
            Close
          </Button>,
          <Button
            key="email"
            type="primary"
            icon={<SendOutlined />}
            href={`mailto:${selectedContact?.email}?subject=Re: ${encodeURIComponent(selectedContact?.subject || 'Your Enquiry')}`}
            style={{ borderRadius: 8, background: '#0284c7', borderColor: '#0284c7' }}
          >
            Reply via Email
          </Button>
        ]}
        width={680}
      >
        {selectedContact && (
          <div style={{ marginTop: 16 }}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Full Name">
                <strong>{selectedContact.full_name}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Email">
                <a href={`mailto:${selectedContact.email}`}>{selectedContact.email}</a>
              </Descriptions.Item>
              <Descriptions.Item label="Company">
                {selectedContact.company || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Category">
                <Tag color={categoryColorMap[selectedContact.inquiry_category] || 'default'} style={{ textTransform: 'capitalize' }}>
                  {selectedContact.inquiry_category}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                <Select
                  size="small"
                  value={selectedContact.status || 'pending'}
                  onChange={(newVal) => handleUpdateContactStatus(selectedContact.id, newVal)}
                  style={{ width: 130 }}
                  options={[
                    { value: 'pending', label: <Tag color="gold" style={{ margin: 0 }}>Pending</Tag> },
                    { value: 'in_progress', label: <Tag color="blue" style={{ margin: 0 }}>In Progress</Tag> },
                    { value: 'resolved', label: <Tag color="green" style={{ margin: 0 }}>Resolved</Tag> },
                    { value: 'closed', label: <Tag color="default" style={{ margin: 0 }}>Closed</Tag> }
                  ]}
                />
              </Descriptions.Item>
              <Descriptions.Item label="Submitted At">
                {formatDateForDisplay(selectedContact.created_at, DATE_FORMATS.DATE_TIME)}
              </Descriptions.Item>
              <Descriptions.Item label="Consent Given">
                {selectedContact.consent_given ? <Tag color="green">Yes (Opted In)</Tag> : <Tag color="default">No</Tag>}
              </Descriptions.Item>
              <Descriptions.Item label="IP Address">
                <code style={{ fontSize: 11 }}>{selectedContact.ip_address || '—'}</code>
              </Descriptions.Item>
              <Descriptions.Item label="Subject" span={2}>
                <strong>{selectedContact.subject}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Message" span={2}>
                <div style={{
                  background: '#f8fafc',
                  padding: '12px 16px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.6,
                  color: '#1e293b'
                }}>
                  {selectedContact.message}
                </div>
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Modal>

      {/* DETAIL MODAL FOR NEWSLETTER SUBSCRIBER */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 17, fontWeight: 700 }}>
            <MailOutlined style={{ color: '#10b981' }} />
            <span>Newsletter Subscriber Profile</span>
          </div>
        }
        open={!!selectedSubscriber}
        onCancel={() => { setSelectedSubscriber(null); setSubscriberDetailData(null); }}
        footer={[
          <Button key="close" onClick={() => { setSelectedSubscriber(null); setSubscriberDetailData(null); }} style={{ borderRadius: 8 }}>
            Close
          </Button>,
          subscriberDetailData?.subscriber?.email && (
            <Button
              key="email"
              type="primary"
              icon={<SendOutlined />}
              href={`mailto:${subscriberDetailData.subscriber.email}`}
              style={{ borderRadius: 8, background: '#10b981', borderColor: '#10b981' }}
            >
              Compose Email
            </Button>
          )
        ]}
        width={780}
      >
        {loadingSubscriberDetail ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <ReloadOutlined spin style={{ fontSize: 28, color: '#10b981' }} />
            <div style={{ marginTop: 12, color: '#64748b' }}>Loading subscriber data...</div>
          </div>
        ) : subscriberDetailData?.subscriber ? (
          <div style={{ marginTop: 16 }}>
            {/* Account Details */}
            <Descriptions bordered column={2} size="small" style={{ marginBottom: 20 }}>
              <Descriptions.Item label="Email">
                <strong>{subscriberDetailData.subscriber.email}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Name">
                {subscriberDetailData.subscriber.name || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                {subscriberDetailData.subscriber.is_active ? (
                  <Tag color="green">Active</Tag>
                ) : (
                  <Tag color="red">Unsubscribed</Tag>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Last Source">
                <Tag color="blue" style={{ textTransform: 'capitalize' }}>
                  {subscriberDetailData.subscriber.last_active_source || 'general'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Subscribed At">
                {formatDateForDisplay(subscriberDetailData.subscriber.created_at, DATE_FORMATS.DATE_TIME)}
              </Descriptions.Item>
              <Descriptions.Item label="Unsubscribed At">
                {subscriberDetailData.subscriber.unsubscribed_at ? formatDateForDisplay(subscriberDetailData.subscriber.unsubscribed_at, DATE_FORMATS.DATE_TIME) : '—'}
              </Descriptions.Item>
              {subscriberDetailData.subscriber.unsubscribe_reason && (
                <Descriptions.Item label="Unsubscribe Reason" span={2}>
                  <span style={{ color: '#ef4444', fontStyle: 'italic' }}>
                    {subscriberDetailData.subscriber.unsubscribe_reason}
                  </span>
                </Descriptions.Item>
              )}
            </Descriptions>

            {/* Notification Preferences */}
            <div style={{ marginBottom: 20 }}>
              <h4 style={{ margin: '0 0 10px 0', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                Delivery Preferences
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <Tag color={subscriberDetailData.subscriber.preferences_instant_alerts ? 'blue' : 'default'}>
                  Instant Alerts: {subscriberDetailData.subscriber.preferences_instant_alerts ? 'ON' : 'OFF'}
                </Tag>
                <Tag color={subscriberDetailData.subscriber.preferences_weekly_digest ? 'green' : 'default'}>
                  Weekly Digest: {subscriberDetailData.subscriber.preferences_weekly_digest ? 'ON' : 'OFF'}
                </Tag>
                <Tag color={subscriberDetailData.subscriber.preferences_general_alerts ? 'cyan' : 'default'}>
                  General Alerts: {subscriberDetailData.subscriber.preferences_general_alerts ? 'ON' : 'OFF'}
                </Tag>
                <Tag color={subscriberDetailData.subscriber.preferences_technology_alerts ? 'geekblue' : 'default'}>
                  Tech Alerts: {subscriberDetailData.subscriber.preferences_technology_alerts ? 'ON' : 'OFF'}
                </Tag>
                <Tag color={subscriberDetailData.subscriber.preferences_industry_alerts ? 'gold' : 'default'}>
                  Industry Alerts: {subscriberDetailData.subscriber.preferences_industry_alerts ? 'ON' : 'OFF'}
                </Tag>
              </div>
            </div>

            {/* Registered Topics & Interests */}
            <div style={{ marginBottom: 20 }}>
              <h4 style={{ margin: '0 0 10px 0', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                Registered Topics & Interests ({subscriberDetailData.interests?.length || 0})
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {subscriberDetailData.interests && subscriberDetailData.interests.length > 0 ? (
                  subscriberDetailData.interests.map((it, idx) => (
                    <Tag
                      key={idx}
                      color={it.interest_type === 'industry' ? 'green' : (it.interest_type === 'technology' ? 'blue' : 'orange')}
                      style={{ borderRadius: 4, padding: '3px 8px' }}
                    >
                      {it.interest_type.toUpperCase()}: <strong>{it.interest_value}</strong>
                    </Tag>
                  ))
                ) : (
                  <span style={{ fontSize: 13, color: '#94a3b8' }}>General / All content (No specific filters)</span>
                )}
              </div>
            </div>

            {/* Touchpoint Activity History */}
            {subscriberDetailData.activities && subscriberDetailData.activities.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <h4 style={{ margin: '0 0 10px 0', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                  Subscription Touchpoint History
                </h4>
                <Table
                  size="small"
                  pagination={false}
                  dataSource={subscriberDetailData.activities}
                  rowKey="id"
                  columns={[
                    { title: 'Source', dataIndex: 'subscription_source', key: 'src', render: s => <Tag color="blue">{s}</Tag> },
                    { title: 'Page Title / Content', dataIndex: 'source_page_title', key: 'title', render: t => t || '—' },
                    { title: 'Interest', dataIndex: 'interest_value', key: 'val', render: (v, r) => `${r.interest_type}:${v}` },
                    { title: 'Date', dataIndex: 'created_at', key: 'dt', render: d => formatDateForDisplay(d, 'YYYY-MM-DD HH:mm') }
                  ]}
                />
              </div>
            )}

            {/* Notification Sent History */}
            {subscriberDetailData.notifications && subscriberDetailData.notifications.length > 0 && (
              <div>
                <h4 style={{ margin: '0 0 10px 0', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                  Publications Dispatched to this Subscriber
                </h4>
                <Table
                  size="small"
                  pagination={false}
                  dataSource={subscriberDetailData.notifications}
                  rowKey="id"
                  columns={[
                    { title: 'Content Title', dataIndex: 'content_title', key: 'title', render: t => t || 'Publication' },
                    { title: 'Notification Type', dataIndex: 'notification_type', key: 'type', render: nt => <Tag color="geekblue">{nt}</Tag> },
                    { title: 'Sent At', dataIndex: 'sent_at', key: 'sent', render: d => formatDateForDisplay(d, 'YYYY-MM-DD HH:mm') }
                  ]}
                />
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      {/* DETAIL MODAL FOR CASE STUDY LEAD */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 17, fontWeight: 700 }}>
            <FileTextOutlined style={{ color: '#0ea5e9' }} />
            <span>Case Study Lead Details #{selectedCaseStudyLead?.id}</span>
          </div>
        }
        open={!!selectedCaseStudyLead}
        onCancel={() => setSelectedCaseStudyLead(null)}
        footer={[
          <Button key="close" onClick={() => setSelectedCaseStudyLead(null)} style={{ borderRadius: 8 }}>
            Close
          </Button>,
          <Button
            key="email"
            type="primary"
            icon={<SendOutlined />}
            href={`mailto:${selectedCaseStudyLead?.email}?subject=Thank you for downloading: ${encodeURIComponent(selectedCaseStudyLead?.case_study_title || 'our Case Study')}`}
            style={{ borderRadius: 8, background: '#0ea5e9', borderColor: '#0ea5e9' }}
          >
            Email Lead
          </Button>
        ]}
        width={680}
      >
        {selectedCaseStudyLead && (
          <div style={{ marginTop: 16 }}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Full Name">
                <strong>{selectedCaseStudyLead.name || 'Anonymous'}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Work Email">
                <a href={`mailto:${selectedCaseStudyLead.email}`}>{selectedCaseStudyLead.email}</a>
              </Descriptions.Item>
              <Descriptions.Item label="Phone / Contact">
                {selectedCaseStudyLead.contact ? (() => {
                  const fullPhone = formatDisplayPhone(selectedCaseStudyLead.country_code, selectedCaseStudyLead.contact);
                  return (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <PhoneOutlined style={{ color: '#10b981' }} />
                      <a href={`tel:${fullPhone.replace(/\s+/g, '')}`} style={{ fontWeight: 600, color: '#0f172a' }}>
                        {fullPhone}
                      </a>
                    </span>
                  );
                })() : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Submission Date">
                {formatDateForDisplay(selectedCaseStudyLead.created_at, DATE_FORMATS.DATE_TIME)}
              </Descriptions.Item>
              <Descriptions.Item label="Case Study Title" span={2}>
                <strong>{selectedCaseStudyLead.case_study_title || `Case Study #${selectedCaseStudyLead.content_id}`}</strong>
                {selectedCaseStudyLead.case_study_slug && (
                  <div style={{ marginTop: 4 }}>
                    <a
                      href={`/case-study/${selectedCaseStudyLead.case_study_slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#4f46e5', fontSize: 12 }}
                    >
                      View Case Study on Website →
                    </a>
                  </div>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="IP Address">
                <code>{selectedCaseStudyLead.ip_address || '—'}</code>
              </Descriptions.Item>
              <Descriptions.Item label="Device / Platform">
                <Tag color="blue">Gated Form Lead</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="User Agent" span={2}>
                <span style={{ fontSize: 12, color: '#64748b', wordBreak: 'break-all' }}>
                  {selectedCaseStudyLead.user_agent || '—'}
                </span>
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Modal>

    </div>
  );
};

export default AdminSubmissions;
