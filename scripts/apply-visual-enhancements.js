const Database = require('better-sqlite3');
const db = new Database('data/nexilanka_cms.db');

const sectionConfigs = {
  // 1. Homepage Hero: subtle dark tech background + fade_in 600ms
  hero: {
    version: 1,
    background: {
      type: 'image',
      imageUrl: '/assets/hero/hero-tech-bg.svg',
      imagePosition: 'center',
      imageSize: 'cover',
      imageRepeat: 'no-repeat'
    },
    overlay: {
      enabled: true,
      type: 'gradient',
      gradientFrom: '#070E1E',
      gradientTo: '#0B1D3A',
      opacity: 85,
      blendMode: 'normal'
    },
    motion: {
      animation: 'fade_in',
      durationMs: 600,
      delayMs: 100,
      easing: 'ease-out',
      trigger: 'load'
    },
    styling: {
      theme: 'custom',
      headingColorHex: '#FFFFFF',
      bodyColorHex: '#E2E8F0'
    }
  },

  // 2. Services Overview: staggered slide_up 500ms
  services_overview: {
    version: 1,
    motion: {
      animation: 'slide_up',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 3. Featured Products: staggered fade_in 500ms
  featured_products: {
    version: 1,
    motion: {
      animation: 'stagger_children',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 4. Portfolio Preview: zoom_in 500ms
  portfolio_preview: {
    version: 1,
    motion: {
      animation: 'zoom_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 5. Why Choose Us: reveal 600ms
  why_choose_us: {
    version: 1,
    motion: {
      animation: 'reveal',
      durationMs: 600,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 6. Stats Counter: fade_in 500ms
  stats_counter: {
    version: 1,
    motion: {
      animation: 'fade_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 7. CTA Banner: fade_in 500ms
  cta_banner: {
    version: 1,
    motion: {
      animation: 'fade_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 8. About Intro: corporate technology workspace photography (split-right) + slide_up 500ms
  about_intro: {
    version: 1,
    layout: {
      variant: 'content_left_media_right',
      verticalAlignment: 'center',
      containerMaxWidth: 'wide'
    },
    media: {
      type: 'image',
      imageUrl: '/assets/about/corporate-workspace.svg',
      imageAlt: 'Nexilanka International Technology Operations Center',
      aspectRatio: '16/9',
      roundedCorners: 'xl',
      shadow: 'lg'
    },
    motion: {
      animation: 'slide_up',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'load'
    }
  },

  // 9. Core Values: subtle slide_up 500ms
  core_values: {
    version: 1,
    motion: {
      animation: 'slide_up',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 10. Leadership: subtle slide_up 500ms
  leadership: {
    version: 1,
    motion: {
      animation: 'slide_up',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 11. Services Hero: fade_in 500ms
  services_hero: {
    version: 1,
    motion: {
      animation: 'fade_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'load'
    }
  },

  // 12. Services Process: staggered slide_up 500ms
  services_process: {
    version: 1,
    motion: {
      animation: 'slide_up',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 13. Contact Intro: fade_in 500ms
  contact_intro: {
    version: 1,
    motion: {
      animation: 'fade_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'load'
    }
  },

  // 14. Contact FAQ: slide_up 500ms
  contact_faq: {
    version: 1,
    motion: {
      animation: 'slide_up',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 15. Careers Hero: fade_in 500ms
  careers_hero: {
    version: 1,
    motion: {
      animation: 'fade_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'load'
    }
  },

  // 16. Careers Culture: collaborative workspace photo + slide_up 500ms
  careers_culture: {
    version: 1,
    layout: {
      variant: 'content_above_media_below',
      containerMaxWidth: 'wide'
    },
    media: {
      type: 'image',
      imageUrl: '/assets/careers/collaborative-workspace.svg',
      imageAlt: 'Nexilanka Agile Collaborative Engineering Workspace',
      aspectRatio: '16/9',
      roundedCorners: 'xl',
      shadow: 'lg'
    },
    motion: {
      animation: 'slide_up',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 17. Portfolio Hero: fade_in 500ms
  portfolio_hero: {
    version: 1,
    motion: {
      animation: 'fade_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'load'
    }
  },

  // 18. Portfolio Case Studies: zoom_in 500ms
  portfolio_case_studies: {
    version: 1,
    motion: {
      animation: 'zoom_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 19. Products Hero: fade_in 500ms
  products_hero: {
    version: 1,
    motion: {
      animation: 'fade_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'load'
    }
  },

  // 20. Products Flagship: staggered fade_in 500ms
  products_flagship: {
    version: 1,
    motion: {
      animation: 'stagger_children',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  },

  // 21. Insights Hero: fade_in 500ms
  insights_hero: {
    version: 1,
    motion: {
      animation: 'fade_in',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'load'
    }
  },

  // 22. Insights Featured Articles: slide_up 500ms
  insights_featured: {
    version: 1,
    motion: {
      animation: 'slide_up',
      durationMs: 500,
      delayMs: 50,
      easing: 'ease-out',
      trigger: 'viewport'
    }
  }
};

const updateStmt = db.prepare(
  "UPDATE page_sections SET published_custom_styles = ?, draft_custom_styles = ?, has_unpublished_changes = 0, last_published_at = datetime('now') WHERE section_key = ?"
);

let count = 0;
for (const [key, config] of Object.entries(sectionConfigs)) {
  const jsonStr = JSON.stringify(config);
  const result = updateStmt.run(jsonStr, jsonStr, key);
  if (result.changes > 0) {
    count++;
    console.log(`[OK] Configured ${key} (${result.changes} row updated)`);
  } else {
    console.log(`[WARN] Section key not found: ${key}`);
  }
}

console.log(`\nSuccessfully configured visual enhancements & motion on ${count} of 22 sections.`);
