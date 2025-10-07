# Alt Text Guidelines for Preta Fit CR

## Purpose

Alternative text (alt text) provides text descriptions for images, making content accessible to screen reader users and providing fallback content when images fail to load.

## General Principles

### 1. Be Descriptive but Concise

- Describe the content and function of the image
- Aim for 125 characters or less
- Include essential information first

### 2. Consider Context

- The alt text should fit naturally in the surrounding content
- Don't start with "image of" or "picture of" (screen readers announce this)
- If the image is decorative only, use empty alt text: `alt=""`

### 3. Be Specific

- ❌ "person exercising"
- ✅ "Woman performing a deadlift with Olympic barbell"

## Site-Specific Examples

### Logo Images

```astro
<Image src={logoPretafit} alt="Preta Fit logo" width={200} height={60} />
```

### Action/Training Images

```astro
<Image
  src={crossfitWorkout}
  alt="CrossFit athletes performing wall balls in group class"
  width={800}
  height={600}
/>
```

### Instructor Photos

```astro
<Image
  src={vanessaVargas}
  alt="Vanessa Vargas, Brazilian Jiu-Jitsu instructor, 2nd degree black belt"
  width={400}
  height={400}
/>
```

### Sponsor/Partner Logos

```astro
<Image
  src={sponsorLogo}
  alt="Villa Tanya hotel logo"
  width={150}
  height={150}
/>
```

### Decorative Images

If an image is purely decorative and doesn't add information:

```astro
<Image src={backgroundPattern} alt="" decorative width={1200} height={400} />
```

## Complex Images

### Infographics or Charts

Provide a brief description in alt text and detailed description in nearby text or a linked page.

```astro
<Image
  src={scheduleChart}
  alt="Weekly class schedule showing morning and evening sessions"
  width={800}
  height={600}
/>
<p>
  Detailed schedule: Monday-Friday 6am, 9am, 5pm, 7pm. Saturday 8am, 10am.
  Sunday 9am only.
</p>
```

## Testing Your Alt Text

### Screen Reader Test

1. Enable VoiceOver (Mac): Cmd + F5
2. Enable NVDA (Windows): Download from nvaccess.org
3. Navigate through images and verify alt text makes sense

### Context Test

Read the page with only alt text (no images). Does it make sense?

### Brevity Test

Is the alt text under 125 characters while still being descriptive?

## Common Mistakes to Avoid

❌ **Too generic**: "image" or "photo"
❌ **Redundant**: "Image of a person doing CrossFit"
❌ **Too long**: Entire paragraphs describing minor details
❌ **Missing context**: Not explaining why the image matters
❌ **Keyword stuffing**: Adding SEO keywords unrelated to image

## Checklist

- [ ] All `<Image>` components have `alt` attribute
- [ ] Alt text describes image content concisely
- [ ] Decorative images use `alt=""`
- [ ] Alt text doesn't start with "image of" or "picture of"
- [ ] Alt text length is reasonable (< 125 chars preferred)
- [ ] Complex images have additional description nearby
- [ ] Tested with screen reader

## Resources

- [W3C Alt Text Decision Tree](https://www.w3.org/WAI/tutorials/images/decision-tree/)
- [WebAIM Alternative Text Guide](https://webaim.org/techniques/alttext/)
- [Accessible Images by Web Accessibility Initiative](https://www.w3.org/WAI/tutorials/images/)
