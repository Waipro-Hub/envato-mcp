#!/usr/bin/env node
import 'dotenv/config';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  searchItems,
  getItemDetails,
  listPurchases,
  downloadPurchase,
  getUserCollections,
  getCollectionItems
} from './envato-api.js';

const server = new McpServer({
  name: 'envato-mcp',
  version: '1.0.0',
});

// Tool 1: Search items
server.tool(
  'search_items',
  'Search assets on Envato (video, audio, graphics, themes, plugins)',
  {
    query: z.string().describe('Search text'),
    site: z.enum(['themeforest', 'videohive', 'audiojungle', 'graphicriver', 'codecanyon', 'photodune']).optional().describe('Envato marketplace site (default: all)'),
    page: z.number().optional().default(1).describe('Page number'),
  },
  async ({ query, site, page }) => {
    try {
      const results = await searchItems(query, site, page);
      return { content: [{ type: 'text' as const, text: JSON.stringify(results, null, 2) }] };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return { content: [{ type: 'text' as const, text: `Error: ${msg}` }], isError: true };
    }
  }
);

// Tool 2: Get item details
server.tool(
  'get_item_details',
  'Get full details of a specific Envato item',
  {
    item_id: z.string().describe('Item ID'),
  },
  async ({ item_id }) => {
    try {
      const details = await getItemDetails(item_id);
      return { content: [{ type: 'text' as const, text: JSON.stringify(details, null, 2) }] };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return { content: [{ type: 'text' as const, text: `Error: ${msg}` }], isError: true };
    }
  }
);

// Tool 3: List purchased items
server.tool(
  'list_purchased_items',
  'List all purchased/licensed items from the connected Envato account',
  {
    page: z.number().optional().default(1).describe('Page number'),
    filter_by: z.enum(['wordpress-themes', 'wordpress-plugins', 'video', 'audio', 'graphics']).optional().describe('Filter by type'),
  },
  async ({ page, filter_by }) => {
    try {
      const purchases = await listPurchases(page, filter_by);
      return { content: [{ type: 'text' as const, text: JSON.stringify(purchases, null, 2) }] };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return { content: [{ type: 'text' as const, text: `Error: ${msg}` }], isError: true };
    }
  }
);

// Tool 4: Download purchase
server.tool(
  'download_purchase',
  'Get download URL for a purchased Envato item',
  {
    item_id: z.string().describe('Item ID to download'),
    purchase_code: z.string().describe('Purchase/license code'),
  },
  async ({ item_id, purchase_code }) => {
    try {
      const download = await downloadPurchase(item_id, purchase_code);
      return { content: [{ type: 'text' as const, text: JSON.stringify(download, null, 2) }] };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return { content: [{ type: 'text' as const, text: `Error: ${msg}` }], isError: true };
    }
  }
);

// Tool 5: Get user collections
server.tool(
  'get_user_collections',
  'Get collections/bookmarks from your Envato account',
  {
    page: z.number().optional().default(1).describe('Page number'),
  },
  async ({ page }) => {
    try {
      const collections = await getUserCollections(page);
      return { content: [{ type: 'text' as const, text: JSON.stringify(collections, null, 2) }] };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return { content: [{ type: 'text' as const, text: `Error: ${msg}` }], isError: true };
    }
  }
);

// Tool 6: Get collection items
server.tool(
  'get_collection_items',
  'Get items inside a specific Envato collection',
  {
    collection_id: z.string().describe('Collection ID'),
  },
  async ({ collection_id }) => {
    try {
      const items = await getCollectionItems(collection_id);
      return { content: [{ type: 'text' as const, text: JSON.stringify(items, null, 2) }] };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return { content: [{ type: 'text' as const, text: `Error: ${msg}` }], isError: true };
    }
  }
);

// Start server
async function main() {
  const transport = new StdioServerTransport();
  console.error('[envato-mcp] Starting server...');
  await server.connect(transport);
  console.error('[envato-mcp] Server connected via stdio');
}

main().catch(err => {
  console.error('[envato-mcp] Fatal:', err);
  process.exit(1);
});
