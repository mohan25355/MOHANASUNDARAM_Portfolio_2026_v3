'use client';

import React, { useState } from 'react';
import { Upload, Trash2, CheckCircle2, AlertCircle, Save, Image as ImageIcon } from 'lucide-react';
import { Project } from '@/types';

interface ProjectImageUploaderProps {
  project: Project;
  onUpdateSuccess?: (updatedProject: Project) => void;
}

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB

export const ProjectImageUploader: React.FC<ProjectImageUploaderProps> = ({ project, onUpdateSuccess }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSavingAlt, setIsSavingAlt] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [coverAlt, setCoverAlt] = useState(
    project.coverImageAlt || `${project.title} cover image by Mohanasundaram B`
  );

  const currentImageUrl = previewUrl || project.coverImageUrl || project.coverImage;

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setSuccessMsg('');
    setImageLoadError(false);

    // 1. MIME type validation
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setErrorMsg('Unsupported image format. Please upload JPG, PNG, WebP or AVIF.');
      return;
    }

    // 2. File size validation (8MB max)
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg('File size exceeds maximum limit of 8 MB.');
      return;
    }

    // Local preview before upload
    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);

    setIsUploading(true);
    setUploadProgress(5);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('entityType', 'project');
      formData.append('entityId', project.id);
      formData.append('mediaType', 'cover');
      formData.append('altText', coverAlt);

      // Upload via XMLHttpRequest to track real-time upload percentage
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/admin/media/upload', true);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(percent);
        }
      };

      const responsePromise = new Promise<{ success: boolean; media: { id: string; url: string } }>((resolve, reject) => {
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const resData = JSON.parse(xhr.responseText);
              resolve(resData);
            } catch (e) {
              reject(new Error('Invalid response payload from server'));
            }
          } else {
            try {
              const errData = JSON.parse(xhr.responseText);
              reject(new Error(errData.error || `Upload failed with HTTP ${xhr.status}`));
            } catch (e) {
              reject(new Error(`Upload failed with status code ${xhr.status}`));
            }
          }
        };
        xhr.onerror = () => reject(new Error('Network error during upload'));
      });

      xhr.send(formData);

      const result = await responsePromise;

      const updatedProject: Project = {
        ...project,
        coverImage: result.media.url,
        coverImageUrl: result.media.url,
        coverImageFileId: result.media.id,
        coverImageAlt: coverAlt,
      };

      setPreviewUrl(result.media.url);
      setIsUploading(false);
      setSuccessMsg('✓ GridFS cover image updated successfully!');
      if (onUpdateSuccess) onUpdateSuccess(updatedProject);
    } catch (err: any) {
      setIsUploading(false);
      setPreviewUrl(null);
      setErrorMsg(err.message || 'Upload failed. Please check network connection.');
    }
  };

  const handleSaveAltText = async () => {
    setIsSavingAlt(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const updatedProject: Project = {
        ...project,
        coverImageAlt: coverAlt,
      };

      const res = await fetch('/api/admin/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: updatedProject }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save image ALT text');
      }

      setIsSavingAlt(false);
      setSuccessMsg('✓ Image ALT text saved.');
      if (onUpdateSuccess) onUpdateSuccess(updatedProject);
    } catch (err: any) {
      setIsSavingAlt(false);
      setErrorMsg(err.message || 'Failed to save ALT text');
    }
  };

  const handleRemoveImage = async () => {
    if (!confirm('Are you sure you want to remove the cover image?')) return;

    setErrorMsg('');
    setSuccessMsg('');

    try {
      const updatedProject: Project = {
        ...project,
        coverImage: '',
        coverImageUrl: '',
        coverImageFileId: '',
        coverImageStoragePath: '',
      };

      const res = await fetch('/api/admin/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: updatedProject }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to remove cover image from project');
      }

      // If project had a GridFS file ID, attempt deletion if unused
      if (project.coverImageFileId) {
        fetch(`/api/admin/media/${project.coverImageFileId}`, { method: 'DELETE' }).catch(() => {});
      }

      setPreviewUrl(null);
      setSuccessMsg('✓ Cover image reference removed.');
      setImageLoadError(false);
      if (onUpdateSuccess) onUpdateSuccess(updatedProject);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to remove image');
    }
  };

  return (
    <div className="bg-[#F9F9F8] border border-black/10 rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-mono font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-neutral-700" />
          <span>PROJECT MEDIA (MONGODB GRIDFS BUCKET)</span>
        </h4>
        {currentImageUrl && !imageLoadError && (
          <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold rounded">
            Active GridFS Image
          </span>
        )}
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-100 border border-red-300 text-red-900 text-xs font-mono rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-mono rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Image Preview & Upload Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
        {/* Preview Container */}
        <div className="sm:col-span-5">
          <div className="relative w-full aspect-[16/10] bg-neutral-200 border border-black/15 rounded-lg overflow-hidden flex items-center justify-center">
            {currentImageUrl && !imageLoadError ? (
              <img
                src={currentImageUrl}
                alt={coverAlt}
                onError={() => setImageLoadError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center p-4">
                <ImageIcon className="w-8 h-8 text-neutral-400 mx-auto mb-1" />
                <span className="text-[10px] font-mono text-neutral-500 uppercase block">
                  {imageLoadError ? 'IMAGE COULD NOT BE LOADED' : 'No GridFS Image Uploaded'}
                </span>
                {imageLoadError && (
                  <span className="text-[9px] font-mono text-neutral-400 block mt-1">
                    Click Replace Image to upload a new cover
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Dropzone & Controls */}
        <div className="sm:col-span-7 space-y-3">
          {isUploading ? (
            <div className="p-4 bg-white border border-black/15 rounded-lg text-center space-y-2 font-mono">
              <span className="text-xs font-bold text-neutral-900 block">
                {uploadProgress < 100 ? `Uploading ${uploadProgress}%` : 'Saving...'}
              </span>
              <div className="w-full bg-neutral-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-black h-2 transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              <label className="block">
                <span className="sr-only">Choose Project Cover Image</span>
                <div className="border-2 border-dashed border-black/20 hover:border-black/50 bg-white p-4 rounded-lg text-center cursor-pointer transition-colors">
                  <Upload className="w-5 h-5 text-neutral-600 mx-auto mb-1" />
                  <span className="text-xs font-mono font-bold text-neutral-900 block">
                    {currentImageUrl ? 'Replace Cover Image' : 'Drag & Drop or Choose Image'}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-500 block mt-0.5">
                    JPG, PNG, WebP or AVIF (Max 8 MB)
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>
              </label>

              {currentImageUrl && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="w-full py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded text-xs font-mono font-bold uppercase flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Cover Image</span>
                </button>
              )}
            </>
          )}

          <div className="space-y-1.5 pt-2 border-t border-black/10">
            <label className="block text-[10px] font-mono uppercase font-bold text-neutral-600">
              IMAGE ALT TEXT (SEO)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={coverAlt}
                onChange={(e) => setCoverAlt(e.target.value)}
                placeholder="Descriptive alt text for Google SEO & accessibility"
                className="flex-1 px-3 py-1.5 border border-black/15 bg-white rounded text-xs font-sans"
              />
              <button
                type="button"
                onClick={handleSaveAltText}
                disabled={isSavingAlt}
                className="px-3 py-1.5 bg-black text-white text-xs font-mono font-bold uppercase rounded hover:bg-neutral-800 transition-colors flex items-center gap-1 shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingAlt ? 'Saving...' : 'SAVE MEDIA'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
