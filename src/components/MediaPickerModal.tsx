'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  Upload,
  Check,
  ImageIcon,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import Image from 'next/image';
import { getClientCsrfToken } from '@/lib/auth/csrfClient';

export interface MediaPickerItem {
  id: number;
  file_name: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  file_path: string;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  created_at: string;
}

export function MediaPickerModal({
  isOpen,
  onClose,
  onSelect,
  title = 'Select Image from Media Library',
}: {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string, item: MediaPickerItem) => void;
  title?: string;
}) {
  const [activeTab, setActiveTab] = useState<'browse' | 'upload'>('browse');
  const [items, setItems] = useState<MediaPickerItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mimeFilter, setMimeFilter] = useState('all');
  const [selectedItem, setSelectedItem] = useState<MediaPickerItem | null>(null);

  // Upload tab state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadAltText, setUploadAltText] = useState('');
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fetchMedia = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (mimeFilter !== 'all') params.set('mimeType', mimeFilter);
      params.set('limit', '50');

      const res = await fetch(`/api/admin/media?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } catch {
      console.error('Failed to load media');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMedia();
    }
  }, [isOpen, searchQuery, mimeFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadFile(file);
      setUploadError(null);
      const url = URL.createObjectURL(file);
      setUploadPreview(url);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      // Get CSRF Token with automatic fallback
      const csrfToken = await getClientCsrfToken();

      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('altText', uploadAltText);

      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: {
          'X-CSRF-Token': csrfToken,
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload media file.');
      }

      // Auto-select and call onSelect
      onSelect(data.file_path, data);
      onClose();
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmSelect = () => {
    if (selectedItem) {
      onSelect(selectedItem.file_path, selectedItem);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-50 text-brand-blue">
              <ImageIcon className="w-5 h-5" />
            </span>
            <h2 className="text-lg font-bold text-brand-dark">{title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-4 px-6 border-b border-slate-100 shrink-0 bg-slate-50/50">
          <button
            onClick={() => setActiveTab('browse')}
            className={`py-3 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'browse'
                ? 'border-brand-blue text-brand-blue'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Browse Library ({items.length})
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'upload'
                ? 'border-brand-blue text-brand-blue'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload New Image</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'browse' ? (
            <div className="space-y-4">
              {/* Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search media..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  {['all', 'image/jpeg', 'image/png', 'image/webp'].map((type) => (
                    <button
                      key={type}
                      onClick={() => setMimeFilter(type)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase ${
                        mimeFilter === type
                          ? 'bg-brand-blue text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {type === 'all' ? 'All' : type.replace('image/', '')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid of Images */}
              {isLoading ? (
                <div className="text-center py-20">
                  <RefreshCw className="w-6 h-6 animate-spin text-slate-400 mx-auto mb-2" />
                  <p className="text-xs text-slate-500">Loading images...</p>
                </div>
              ) : items.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl p-6">
                  <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <h4 className="text-sm font-bold text-slate-700">No media files found</h4>
                  <p className="text-xs text-slate-500 mt-1">Upload an image to start populating your library.</p>
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="mt-3 px-3 py-1.5 rounded-lg bg-brand-blue text-white text-xs font-semibold"
                  >
                    Upload Now
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {items.map((item) => {
                    const isSelected = selectedItem?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedItem(item)}
                        className={`group relative rounded-xl border overflow-hidden cursor-pointer transition-all aspect-square flex flex-col justify-between bg-slate-50 ${
                          isSelected
                            ? 'border-brand-blue ring-2 ring-brand-blue shadow-md'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="relative w-full h-full flex items-center justify-center p-2">
                          <img
                            src={item.file_path}
                            alt={item.alt_text || item.original_name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>

                        {isSelected && (
                          <div className="absolute top-2 right-2 bg-brand-blue text-white p-1 rounded-full shadow-md">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}

                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 text-white">
                          <p className="text-[11px] font-medium truncate">{item.original_name}</p>
                          <p className="text-[10px] text-slate-300">
                            {item.width && item.height ? `${item.width}×${item.height} • ` : ''}
                            {(item.file_size / 1024).toFixed(0)} KB
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* Upload Tab */
            <form onSubmit={handleUploadSubmit} className="max-w-md mx-auto space-y-4 py-4">
              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-brand-blue transition-colors">
                {uploadPreview ? (
                  <div className="space-y-3">
                    <img
                      src={uploadPreview}
                      alt="Upload preview"
                      className="max-h-48 mx-auto rounded-lg object-contain border border-slate-200 shadow-sm"
                    />
                    <p className="text-xs text-slate-600 font-medium truncate">{uploadFile?.name}</p>
                    <label className="inline-block text-xs text-brand-blue font-bold cursor-pointer hover:underline">
                      Change File
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="hidden" />
                    </label>
                  </div>
                ) : (
                  <label className="cursor-pointer block space-y-2">
                    <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">Click to upload or drag image here</p>
                    <p className="text-[11px] text-slate-400">JPEG, PNG, WebP up to 5 MB</p>
                    <input
                      type="file"
                      required
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Alt Text / Description (Optional)</label>
                <input
                  type="text"
                  value={uploadAltText}
                  onChange={(e) => setUploadAltText(e.target.value)}
                  placeholder="Describe the image for accessibility & SEO..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <button
                type="submit"
                disabled={!uploadFile || isUploading}
                className="w-full py-2.5 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isUploading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{isUploading ? 'Uploading & Validating...' : 'Upload & Select'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        {activeTab === 'browse' && (
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
            <div className="text-xs text-slate-500">
              {selectedItem ? (
                <span>
                  Selected: <strong className="text-slate-800">{selectedItem.original_name}</strong>
                </span>
              ) : (
                <span>Click an image to select it</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSelect}
                disabled={!selectedItem}
                className="px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white text-xs font-semibold shadow-md transition-all disabled:opacity-50"
              >
                Confirm Selection
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
