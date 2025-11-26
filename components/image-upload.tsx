'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, ImagePlus, X } from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';
import { useAuth } from '@/lib/auth-context';

interface ImageUploadProps {
    onUploadAction: (url: string) => void;
    onRemoveAction: () => void;
    value?: string;
    disabled?: boolean;
}

export function ImageUpload({ onUploadAction, onRemoveAction, value, disabled }: ImageUploadProps) {
    const { accessToken, logout } = useAuth();
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Please upload an image file');
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            toast.error('Image must be less than 2MB');
            return;
        }

        try {
            setIsUploading(true);

            // Create FormData to send to API
            const formData = new FormData();
            formData.append('file', file);

            if (!accessToken) {
                toast.error('You must be logged in to upload images');
                return;
            }

            const response = await fetch('/api/upload', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                },
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    toast.error('Session expired. Please login again.');
                    logout();
                    return;
                }
                throw new Error(data.error || 'Failed to upload image');
            }

            onUploadAction(data.data.url);
            toast.success('Image uploaded successfully');
        } catch (error: any) {
            console.error('Error uploading image:', error);
            toast.error(error.message || 'Failed to upload image');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    if (value) {
        return (
            <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
                <Button
                    type="button"
                    onClick={onRemoveAction}
                    variant="destructive"
                    size="icon"
                    className="absolute right-2 top-2 z-10"
                    disabled={disabled}
                >
                    <X className="h-4 w-4" />
                </Button>
                <Image
                    src={value}
                    alt="Uploaded image"
                    fill
                    className="object-cover"
                />
            </div>
        );
    }

    return (
        <div className="flex items-center gap-4">
            <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileChange}
                disabled={disabled || isUploading}
            />
            <Button
                type="button"
                variant="outline"
                disabled={disabled || isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full"
            >
                {isUploading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <ImagePlus className="mr-2 h-4 w-4" />
                )}
                Add Image
            </Button>
        </div>
    );
}
