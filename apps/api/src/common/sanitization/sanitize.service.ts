import { Injectable } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';

@Injectable()
export class SanitizeService {
  /**
   * Sanitize HTML content to prevent XSS attacks
   * Allows only safe HTML tags and attributes
   */
  sanitizeHtml(html: string): string {
    if (!html || typeof html !== 'string') {
      return '';
    }

    return sanitizeHtml(html, {
      allowedTags: [
        'p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li', 'blockquote', 'a', 'img',
      ],
      allowedAttributes: {
        a: ['href', 'title', 'target'],
        img: ['src', 'alt', 'width', 'height'],
      },
      allowedSchemes: ['http', 'https', 'mailto'],
      // Remove all style attributes and script tags
      disallowedTagsMode: 'discard',
    });
  }

  /**
   * Sanitize plain text - removes all HTML
   */
  sanitizeText(text: string): string {
    if (!text || typeof text !== 'string') {
      return '';
    }

    return sanitizeHtml(text, {
      allowedTags: [],
      allowedAttributes: {},
    });
  }

  /**
   * Sanitize user input for listings (title, description, etc.)
   */
  sanitizeListingContent(content: string): string {
    if (!content || typeof content !== 'string') {
      return '';
    }

    // First, sanitize HTML
    let sanitized = this.sanitizeHtml(content);

    // Remove excessive whitespace
    sanitized = sanitized.replace(/\s+/g, ' ').trim();

    // Limit length (prevent extremely long content)
    const maxLength = 10000;
    if (sanitized.length > maxLength) {
      sanitized = sanitized.substring(0, maxLength);
    }

    return sanitized;
  }

  /**
   * Sanitize contact name
   */
  sanitizeName(name: string): string {
    if (!name || typeof name !== 'string') {
      return '';
    }

    // Remove HTML and keep only alphanumeric, spaces, and common name characters
    return this.sanitizeText(name)
      .replace(/[^a-zA-Z0-9\s\-'\.]/g, '')
      .trim()
      .substring(0, 100); // Max 100 characters
  }

  /**
   * Sanitize address fields
   */
  sanitizeAddress(address: string): string {
    if (!address || typeof address !== 'string') {
      return '';
    }

    return this.sanitizeText(address)
      .replace(/[<>]/g, '') // Remove angle brackets
      .trim()
      .substring(0, 500); // Max 500 characters
  }
}
