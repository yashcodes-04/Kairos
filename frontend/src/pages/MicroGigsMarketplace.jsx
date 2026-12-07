import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, IndianRupee, Clock, Briefcase, PlusCircle,
  CheckCircle2, Layers, Eye, Send
} from 'lucide-react';
import { api } from '../services/api';
import SubmitProposalModal from '../components/SubmitProposalModal';
import CreateGigModal from '../components/CreateGigModal';
import './MicroGigs.css';

const CATEGORIES = [
  'All',
  'Development',
  'Design',
  'Writing',
  'Video & Media',
  'Marketing',
  'Data & AI',
];

export default function MicroGigsMarketplace({ user, onNavigate }) {
  const navigate = useNavigate();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [selectedGigForProposal, setSelectedGigForProposal] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const isRecruiter = user?.role === 'Recruiter';

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getGigs({
        studentId: user?.role === 'Student' ? user.id : undefined,
      });
      setGigs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading gigs:', err);
      setError('Could not load micro-gigs. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
    const handleSync = () => { loadData(); };
    window.addEventListener('kairos_gigs_updated', handleSync);
    window.addEventListener('kairos_proposals_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('kairos_gigs_updated', handleSync);
      window.removeEventListener('kairos_proposals_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [loadData]);

  const filteredGigs = useMemo(() => {
    return gigs.filter((gig) => {
      // Category match
      if (category !== 'All' && gig.category.toLowerCase() !== category.toLowerCase()) {
        return false;
      }
      // Status match
      if (statusFilter !== 'All' && gig.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      // Budget range
      if (minBudget && Number(gig.budget) < Number(minBudget)) {
        return false;
      }
      if (maxBudget && Number(gig.budget) > Number(maxBudget)) {
        return false;
      }
      // Text search
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const skillsText = Array.isArray(gig.skills) ? gig.skills.join(' ') : '';
        const match = `${gig.title} ${gig.description} ${gig.category} ${skillsText} ${gig.company_name || ''}`
          .toLowerCase()
          .includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [gigs, category, statusFilter, minBudget, maxBudget, search]);

  const openGigsCount = useMemo(() => gigs.filter((g) => g.status === 'Open').length, [gigs]);
  const totalBudget = useMemo(() => gigs.reduce((acc, g) => acc + (Number(g.budget) || 0), 0), [gigs]);

  const getStatusBadge = (status) => {
    const s = (status || 'Open').toLowerCase().replace(' ', '-');
    return <span className={`gig-status-badge ${s}`}>{status}</span>;
  };

  return (
    <div className="micro-gigs-page">
      {/* Hero Section */}
      <section className="gigs-hero">
        <div>
          <span className="small-heading">PAID STUDENT OPPORTUNITIES</span>
          <h1>Micro-Gigs Marketplace</h1>
          <p>
            {isRecruiter
              ? 'Post short-term paid tasks, review student proposals, and get quality deliverables delivered on time.'
              : 'Take on bite-sized, paid tasks from verified employers to build your portfolio and earn money.'}
          </p>
        </div>

        <div className="gigs-hero-stats">
          <div className="gigs-stat-pill">
            <Layers size={16} color="var(--green)" />
            <span><b>{openGigsCount}</b> open gigs</span>
          </div>
          <div className="gigs-stat-pill">
            <IndianRupee size={16} color="var(--green)" />
            <span><b>₹{totalBudget.toLocaleString()}</b> total value</span>
          </div>
          {isRecruiter && (
            <button
              type="button"
              className="gig-action-btn primary"
              onClick={() => setShowCreateModal(true)}
              style={{ padding: '8px 16px', borderRadius: '20px' }}
            >
              <PlusCircle size={15} /> Post a Micro-Gig
            </button>
          )}
        </div>
      </section>

      {/* Filter Panel */}
      <div className="gigs-filter-panel">
        <div className="gigs-search-row">
          <div className="gigs-search-input-wrap">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search by gig title, skills, keywords, or company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="gigs-budget-filter-wrap">
            <span>Budget:</span>
            <input
              type="number"
              placeholder="Min ₹"
              className="gigs-budget-input"
              value={minBudget}
              onChange={(e) => setMinBudget(e.target.value)}
            />
            <span>–</span>
            <input
              type="number"
              placeholder="Max ₹"
              className="gigs-budget-input"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
            />
          </div>

          <div style={{ marginLeft: 'auto' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--line)',
                background: 'var(--cream)',
                color: 'var(--ink)',
                fontSize: '12px',
                fontFamily: 'inherit',
                fontWeight: 600,
              }}
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        {/* Categories */}
        <div className="gigs-category-pills">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-pill-btn ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Gigs */}
      {loading ? (
        <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--muted)' }}>
          <p>Loading micro-gigs marketplace...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '16px 20px', background: '#fdf2f2', color: '#b43c36', borderRadius: '10px', textAlign: 'center' }}>
          {error}
        </div>
      ) : filteredGigs.length === 0 ? (
        <div className="student-empty" style={{ margin: '40px auto' }}>
          <span><Search size={24} /></span>
          <h3>No micro-gigs found</h3>
          <p>Try adjusting your search keywords, budget limits, or category filter.</p>
        </div>
      ) : (
        <div className="gigs-grid">
          {filteredGigs.map((gig) => {
            const hasApplied = gig.has_applied;
            const isOpen = gig.status === 'Open';

            return (
              <article key={gig.id} className="gig-card">
                <div>
                  <div className="gig-card-header">
                    <span className="gig-card-category-tag">{gig.category}</span>
                    {getStatusBadge(gig.status)}
                  </div>

                  <h3 className="gig-card-title">{gig.title}</h3>
                  <div className="gig-card-company">
                    <Briefcase size={14} />
                    <span>{gig.company_name}</span>
                  </div>

                  <p className="gig-card-desc">{gig.description}</p>

                  {gig.skills && gig.skills.length > 0 && (
                    <div className="gig-card-skills">
                      {gig.skills.map((skill) => (
                        <span key={skill} className="gig-skill-chip">{skill}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="gig-card-meta-row">
                    <div className="gig-budget-amount">
                      <span>Fixed Budget</span>
                      <strong>₹{Number(gig.budget).toLocaleString()}</strong>
                    </div>

                    <div className="gig-card-deadline">
                      <Clock size={13} />
                      <span>Due: {gig.deadline}</span>
                    </div>
                  </div>

                  <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{gig.proposal_count || 0} proposal{(gig.proposal_count || 0) === 1 ? '' : 's'}</span>
                    <span>{gig.vacancies || 1} vacancy{(gig.vacancies || 1) === 1 ? '' : 'ies'} ({gig.accepted_count || 0} filled)</span>
                  </div>

                  <div className="gig-card-actions">
                    <button
                      type="button"
                      className="gig-action-btn secondary"
                      onClick={() => navigate(`/gigs/${gig.id}`)}
                    >
                      <Eye size={14} /> View Details
                    </button>

                    {!isRecruiter && (
                      hasApplied ? (
                        <button
                          type="button"
                          className="gig-action-btn secondary"
                          onClick={() => {
                            if (onNavigate) onNavigate('my-gigs');
                            else navigate('/student?tab=my-gigs');
                          }}
                          style={{ borderColor: 'var(--green)', color: 'var(--green)', background: 'var(--light-green)' }}
                        >
                          <CheckCircle2 size={14} /> Proposal Sent
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="gig-action-btn primary"
                          onClick={() => setSelectedGigForProposal(gig)}
                          disabled={!isOpen}
                        >
                          <Send size={14} /> Apply Now
                        </button>
                      )
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Submit Proposal Modal */}
      {selectedGigForProposal && (
        <SubmitProposalModal
          gig={selectedGigForProposal}
          user={user}
          onClose={() => setSelectedGigForProposal(null)}
          onSuccess={loadData}
        />
      )}

      {/* Create Gig Modal (Recruiter) */}
      {showCreateModal && (
        <CreateGigModal
          user={user}
          onClose={() => setShowCreateModal(false)}
          onSuccess={loadData}
        />
      )}
    </div>
  );
}
