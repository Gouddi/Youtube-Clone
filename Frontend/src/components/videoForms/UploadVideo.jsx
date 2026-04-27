import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Film, ArrowLeft } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { updateUser } from '../../store/authSlice';
import Toast from '../Toaster'; 
import useFetch from '../../hooks/useFetch'; // Import your custom hook
import { validateVideoUrlForUpload, getYouTubeEmbedSrc } from '../../utils/videoUrlUtils';

const CreateVideo = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [formData, setFormData] = useState({
    title: '', description: '', videoUrl: '', thumbnailUrl: '', category: ''
  });
  const [toast, setToast] = useState(null);

  const videoPreviewEmbed = useMemo(
    () => (formData.videoUrl ? getYouTubeEmbedSrc(formData.videoUrl) : null),
    [formData.videoUrl]
  );

  // 1. Memoize headers to prevent infinite re-renders in useFetch
  const headers = useMemo(() => ({
    Authorization: `Bearer ${localStorage.getItem('token')}`
  }), []);

  // 2. Hook for Video Creation (POST)
  const [createTrigger, setCreateTrigger] = useState(null);
  const { 
    data: createResponse, 
    loading: createLoading, 
    error: createError 
  } = useFetch(createTrigger, 'POST', formData, headers);

  // 3. Hook for Syncing User Data (GET)
  const [refreshTrigger, setRefreshTrigger] = useState(null);
  const { 
    data: refreshedUser, 
    error: refreshError 
  } = useFetch(refreshTrigger, 'GET', null, headers);

  // 4. Handle Video Creation Response
  useEffect(() => {
    if (createResponse) {
      // Step 1 Success: Trigger the profile refresh
      setRefreshTrigger('/api/auth/me');
    }
    if (createError) {
      setToast({ 
        type: "error", 
        title: "Error", 
        message: createError.response?.data?.message || "Failed to upload." 
      });
      setCreateTrigger(null); // Reset trigger to allow retry
    }
  }, [createResponse, createError]);

  // 5. Handle Profile Sync and Navigation
  useEffect(() => {
    if (refreshedUser) {
      // Step 2 Success: Update Redux and redirect
      dispatch(updateUser(refreshedUser));
      setToast({ type: "success", title: "Success", message: "Video published! Redirecting..." });
      setTimeout(() => navigate(-1), 1500);
    }
    if (refreshError) {
      setToast({ 
        type: "error", 
        title: "Sync Error", 
        message: "Video created but failed to sync user data." 
      });
    }
  }, [refreshedUser, refreshError, dispatch, navigate]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.videoUrl || !formData.thumbnailUrl) {
      return setToast({ type: "error", title: "Validation Error", message: "Missing required fields." });
    }

    const urlCheck = validateVideoUrlForUpload(formData.videoUrl);
    if (!urlCheck.ok) {
      return setToast({ type: "error", title: "Validation Error", message: urlCheck.message });
    }

    // Trigger the hook
    setCreateTrigger('/api/videos');
  };

  return (
    <div className="bg-yt-bg min-h-screen p-3 sm:p-6 transition-colors duration-300">
      {toast && <Toast type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast(null)} />}
      
      <div className="max-w-6xl mx-auto">
        <button 
          onClick={() => navigate(-1)} 
          className="flex items-center gap-2 text-yt-muted hover:text-yt-text mb-4 sm:mb-6 transition-colors font-bold text-xs uppercase tracking-wider"
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div className="bg-yt-surface border border-yt-border rounded-xl sm:rounded-2xl p-4 sm:p-6 md:p-8 shadow-xl">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold mb-6 sm:mb-8 flex items-center gap-2 sm:gap-3 text-yt-text">
            <Upload className="text-yt-primary" size={20} sm:size={24} /> 
            <span className="hidden sm:inline">Create New Video</span>
            <span className="sm:hidden">New Video</span>
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-12">
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              <div className="space-y-1 sm:space-y-2">
                <label className="text-xs font-bold text-yt-muted uppercase ml-1">Title*</label>
                <input 
                  name="title" 
                  value={formData.title} 
                  onChange={handleChange} 
                  className="w-full bg-yt-bg border border-yt-border p-2.5 sm:p-3 rounded-lg sm:rounded-xl focus:border-yt-primary outline-none text-yt-text text-sm sm:text-base transition-colors" 
                  placeholder="What's your video about?" 
                />
              </div>

              <div className="space-y-1 sm:space-y-2">
                <label className="text-xs font-bold text-yt-muted uppercase ml-1">Description</label>
                <textarea 
                  name="description" 
                  value={formData.description} 
                  onChange={handleChange} 
                  className="w-full bg-yt-bg border border-yt-border p-2.5 sm:p-3 rounded-lg sm:rounded-xl h-24 sm:h-32 outline-none text-yt-text text-sm sm:text-base transition-colors resize-none" 
                  placeholder="Tell viewers about your video" 
                />
              </div>

              <div className="space-y-1 sm:space-y-2">
                <label className="text-xs font-bold text-yt-muted uppercase ml-1">Video URL*</label>
                <input 
                  name="videoUrl" 
                  placeholder="https://example.com/video.mp4 or YouTube link" 
                  value={formData.videoUrl} 
                  onChange={handleChange} 
                  className="w-full bg-yt-bg border border-yt-border p-2.5 sm:p-3 rounded-lg sm:rounded-xl outline-none text-yt-text text-sm sm:text-base transition-colors" 
                />
                <p className="text-xs text-yt-muted ml-1 leading-relaxed">
                  Use a direct link to an MP4 or WebM file, or a YouTube watch, Shorts, embed, or youtu.be URL. Generic page or viewer-only share links will not play in the built-in player.
                </p>
              </div>

              <div className="space-y-1 sm:space-y-2">
                <label className="text-xs font-bold text-yt-muted uppercase ml-1">Thumbnail URL*</label>
                <input 
                  name="thumbnailUrl" 
                  placeholder="https://example.com/thumbnail.jpg" 
                  value={formData.thumbnailUrl} 
                  onChange={handleChange} 
                  className="w-full bg-yt-bg border border-yt-border p-2.5 sm:p-3 rounded-lg sm:rounded-xl outline-none text-yt-text text-sm sm:text-base transition-colors" 
                />
              </div>

              <div className="space-y-1 sm:space-y-2">
                <label className="text-xs font-bold text-yt-muted uppercase ml-1">Category</label>
                <input 
                  name="category" 
                  placeholder="e.g., Gaming, Music, Education" 
                  value={formData.category} 
                  onChange={handleChange} 
                  className="w-full bg-yt-bg border border-yt-border p-2.5 sm:p-3 rounded-lg sm:rounded-xl outline-none text-yt-text text-sm sm:text-base transition-colors" 
                />
              </div>
              
              <button 
                type="submit" 
                disabled={createLoading}
                className="w-full bg-yt-primary text-white font-bold sm:font-black py-3 sm:py-4 rounded-lg sm:rounded-xl hover:opacity-90 active:scale-[0.98] transition-all uppercase tracking-wide sm:tracking-widest shadow-lg shadow-yt-primary/20 text-sm sm:text-base disabled:opacity-50"
              >
                {createLoading ? "Publishing..." : "Publish Video"}
              </button>
            </form>

            <div className="space-y-3 sm:space-y-4">
              <p className="text-xs font-bold text-yt-muted uppercase">Preview</p>
              
              <div className="aspect-video bg-black rounded-lg sm:rounded-2xl overflow-hidden border border-yt-border flex items-center justify-center">
                {formData.videoUrl ? (
                  videoPreviewEmbed ? (
                    <iframe
                      title="Video preview"
                      src={videoPreviewEmbed}
                      className="h-full w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    />
                  ) : (
                    <video 
                      src={formData.videoUrl} 
                      className="w-full h-full"
                      controls
                    />
                  )
                ) : (
                  <Film className="text-yt-muted" size={32} />
                )}
              </div>
              
              <div className="p-3 sm:p-4 bg-yt-bg rounded-lg sm:rounded-xl border border-yt-border flex gap-3 sm:gap-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-yt-surface flex-shrink-0 overflow-hidden border border-yt-border flex items-center justify-center">
                  {formData.thumbnailUrl ? (
                    <img 
                      src={formData.thumbnailUrl} 
                      className="w-full h-full object-cover" 
                      alt="preview"
                    />
                  ) : (
                    <Film size={16} className="text-yt-muted" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-yt-text line-clamp-2 text-sm sm:text-base">
                    {formData.title || "Untitled Video"}
                  </h4>
                  <p className="text-yt-muted text-xs uppercase font-bold mt-1">
                    {formData.category || "General"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateVideo;