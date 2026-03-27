
import React, { useState, useRef } from 'react';
import { Language, User } from '../types';

interface VideoItem {
    id: string;
    title: string;
    description: string;
    url: string;
    thumbnail: string;
    isPremium: boolean;
    price?: number;
    duration: string;
}

interface VideoSectionProps {
    language: Language;
    user: User | null;
}

const VideoSection: React.FC<VideoSectionProps> = ({ language, user }) => {
    const [videos, setVideos] = useState<VideoItem[]>([
        {
            id: '1',
            title: 'Seenaa Gootota Oromoo - Kutaa 1',
            description: 'Seenaa gootota Oromoo kanneen seenaa keessatti qabsoo guddaa taasisan.',
            url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            thumbnail: 'https://picsum.photos/seed/history/400/225',
            isPremium: false,
            duration: '10:25'
        },
        {
            id: '2',
            title: 'Barnoota Afaan Oromoo - Audio Book',
            description: 'Barnoota Afaan Oromoo haala salphaa ta\'een barachuuf.',
            url: 'https://www.w3schools.com/html/movie.mp4',
            thumbnail: 'https://picsum.photos/seed/language/400/225',
            isPremium: true,
            price: 50,
            duration: '45:00'
        }
    ]);

    const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const getT = (lang: Language) => {
        const content = {
            om: {
                title: "Viidiyoo & Audio Book",
                upload: "Viidiyoo Ol-fe'i",
                free: "Bilisa",
                premium: "Kaffaltii",
                buy: "Bitadhu",
                watch: "Daawwadhu",
                noVideos: "Viidiyoon hin jiru",
                uploading: "Ol-fe'amaa jira...",
                success: "Viidiyoon milkaa'inaan ol-fe'ameera!",
                error: "Dogoggorri uumameera.",
                balance: "Balance Kee:",
                insufficient: "Balance gahaa hin qabdu.",
                close: "Cufi"
            },
            en: {
                title: "Video & Audio Books",
                upload: "Upload Video",
                free: "Free",
                premium: "Premium",
                buy: "Buy Now",
                watch: "Watch Now",
                noVideos: "No videos found",
                uploading: "Uploading...",
                success: "Video uploaded successfully!",
                error: "An error occurred.",
                balance: "Your Balance:",
                insufficient: "Insufficient balance.",
                close: "Close"
            }
        };
        return (content as any)[lang] || content.en;
    };

    const t = getT(language);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        // Simulate upload
        setTimeout(() => {
            const newVideo: VideoItem = {
                id: Date.now().toString(),
                title: file.name.split('.')[0],
                description: "Viidiyoo haaraa ol-fe'ame.",
                url: URL.createObjectURL(file),
                thumbnail: 'https://picsum.photos/seed/upload/400/225',
                isPremium: false,
                duration: '0:00'
            };
            setVideos([newVideo, ...videos]);
            setUploading(false);
        }, 2000);
    };

    const handleWatch = (video: VideoItem) => {
        if (video.isPremium) {
            if ((user?.walletBalance || 0) < (video.price || 0)) {
                alert(t.insufficient);
                return;
            }
            // In a real app, we would deduct the balance here
        }
        setPlayingVideoId(video.id);
    };

    return (
        <div className="p-4 md:p-6 bg-white/50 backdrop-blur-xl rounded-3xl border border-white/40 shadow-xl">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                    <h2 className="text-2xl font-black text-gray-900 flex items-center gap-2">
                        <span className="text-3xl">🎬</span> {t.title}
                    </h2>
                    <p className="text-sm text-gray-500 font-medium">{t.balance} {user?.walletBalance || 0} ORO</p>
                </div>
                
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="aura-btn"
                >
                    <div className="aura-effect"></div>
                    <div className="aura-content py-2 px-6 text-sm flex items-center gap-2">
                        {uploading ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : '📤'} {uploading ? t.uploading : t.upload}
                    </div>
                </button>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    accept="video/*" 
                    className="hidden" 
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {videos.map((video) => (
                    <div key={video.id} className="group bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all hover:-translate-y-1">
                        <div className="relative aspect-video overflow-hidden bg-black">
                            {playingVideoId === video.id ? (
                                <div className="w-full h-full relative">
                                    <video 
                                        src={video.url} 
                                        controls 
                                        autoPlay 
                                        className="w-full h-full"
                                    />
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setPlayingVideoId(null);
                                        }}
                                        className="absolute top-2 right-2 bg-black/50 backdrop-blur-md text-white text-[10px] px-2 py-1 rounded-full hover:bg-black/70 transition-all z-10"
                                    >
                                        {t.close}
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <img 
                                        src={video.thumbnail} 
                                        alt={video.title} 
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                        referrerPolicy="no-referrer"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                                        <span className="text-white text-xs font-bold">{video.duration}</span>
                                    </div>
                                    {video.isPremium && (
                                        <div className="absolute top-2 right-2 bg-yellow-400 text-black text-[10px] font-black px-2 py-1 rounded-full shadow-lg flex items-center gap-1">
                                            👑 {video.price} ORO
                                        </div>
                                    )}
                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white text-2xl">
                                            ▶️
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                        <div className="p-4">
                            <h3 className="font-bold text-gray-900 mb-1 line-clamp-1">{video.title}</h3>
                            <p className="text-xs text-gray-500 mb-4 line-clamp-2">{video.description}</p>
                            {playingVideoId !== video.id && (
                                <button 
                                    onClick={() => handleWatch(video)}
                                    className={`w-full py-2 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${
                                        video.isPremium 
                                        ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white shadow-lg shadow-orange-500/20' 
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                    }`}
                                >
                                    {video.isPremium ? t.buy : t.watch}
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {videos.length === 0 && (
                <div className="text-center py-20">
                    <div className="text-6xl mb-4">📭</div>
                    <p className="text-gray-400 font-bold">{t.noVideos}</p>
                </div>
            )}
        </div>
    );
};

export default VideoSection;
