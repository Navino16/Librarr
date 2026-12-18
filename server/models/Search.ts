import { BookResult } from './Book.js';
import { AlbumResult } from './Music.js';

export interface SearchResult {
  type: 'book' | 'music';
  book?: BookResult;
  album?: AlbumResult;
}

export interface SearchResponse {
  page: number;
  totalPages: number;
  totalResults: number;
  results: SearchResult[];
}
