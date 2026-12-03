import React, { useState } from 'react'
import TemplateBuilder from '../components/TemplateBuilder'
import TemplateList from '../components/TemplateList'
import usePermissions from '../hooks/usePermissions'
import { PERMISSIONS } from '../config/permissions'
import PageHeader from '../components/common/PageHeader'

export default function TemplatePage() {
  const [view, setView] = useState('list')
  const [editingTemplateId, setEditingTemplateId] = useState(null)
  const { can, role } = usePermissions()

  const handleNewTemplate = () => {
    setEditingTemplateId(null)
    setView('builder')
  }

  const handleEditTemplate = (templateId) => {
    setEditingTemplateId(templateId)
    setView('builder')
  }

  const handleSave = () => {
    setView('list')
    setEditingTemplateId(null)
  }

  if (view === 'builder' && !editingTemplateId && !can(PERMISSIONS.TEMPLATES_CREATE)) {
    setView('list')
    return null
  }

  return (
    <div className="space-y-6">
      {role !== 'SUPER_ADMIN' && (
        <PageHeader
          title={view === 'builder' ? (editingTemplateId ? 'Edit template' : 'New template') : 'Templates'}
          description={view === 'list' ? 'Create and manage newsletter templates.' : undefined}
        />
      )}
      <nav className="flex gap-2">
        <button
          onClick={() => setView('list')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            view === 'list'
              ? 'bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] text-white shadow-sm'
              : 'bg-white border border-[#DCE5F2] text-[#475569] hover:border-[#2563EB] hover:text-[#0B152B]'
          }`}
        >
          Templates
        </button>
        {can(PERMISSIONS.TEMPLATES_CREATE) && (
          <button
            onClick={handleNewTemplate}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              view === 'builder' && !editingTemplateId
                ? 'bg-gradient-to-r from-[#C9962C] to-[#E2B75B] text-[#0B152B] shadow-sm'
                : 'bg-white border border-[#DCE5F2] text-[#475569] hover:border-[#D4A037] hover:text-[#0B152B]'
            }`}
          >
            + New Template
          </button>
        )}
      </nav>

      {view === 'list' ? (
        <TemplateList onEdit={handleEditTemplate} onSelect={() => {}} />
      ) : (
        <TemplateBuilder templateId={editingTemplateId} onSave={handleSave} />
      )}
    </div>
  )
}