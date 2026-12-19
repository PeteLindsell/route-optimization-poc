import { useState } from 'react';
import type { Route } from '../types';
import { generateGoogleMapsUrl } from '../utils/googleMapsUrl';

interface RouteLinksProps {
  route: Route;
  startPoint: string;
}

export function RouteLinks({ route, startPoint }: RouteLinksProps) {
  const [copied, setCopied] = useState(false);
  const url = generateGoogleMapsUrl(route, startPoint);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  return (
    <div className="border-t border-gray-200 pt-4 mt-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h5 className="text-sm font-semibold text-gray-700">Google Maps link</h5>
          <p className="text-xs text-gray-500 mt-1">
            Share this link with the driver for turn-by-turn navigation
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyLink}
          className={`flex-shrink-0 px-4 py-2 rounded-lg font-semibold text-sm transition-all shadow-sm ${
            copied
              ? 'bg-green-100 text-green-800 border-2 border-green-300'
              : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md'
          }`}
          disabled={copied}
        >
          {copied ? 'Copied!' : 'Copy Link'}
        </button>
      </div>

      <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-blue-600 hover:text-blue-800 hover:underline break-all font-mono"
        >
          {url}
        </a>
      </div>

      {copied && (
        <div className="text-sm text-green-700 bg-green-50 rounded-lg px-4 py-2 flex items-center border border-green-200">
          Link copied to clipboard!
        </div>
      )}
    </div>
  );
}
