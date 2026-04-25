import { Photo, Collection } from "@/types/photos";

// Static collections shipped with the template.
// Edit/extend to match your own photo library.
export const SEED_COLLECTIONS: Collection[] = [
  { id: "flowers", name: "Flowers", coverPhotoId: "flower-1" },
  { id: "food", name: "Food", coverPhotoId: "food-1" },
  { id: "friends", name: "Friends", coverPhotoId: "friend-1" },
];

// Seed photos. Drop your own images into `public/photos/` and reference them
// here. URLs are relative to the public dir at runtime.
export const SEED_PHOTOS: Omit<Photo, "isFavorite">[] = [];
