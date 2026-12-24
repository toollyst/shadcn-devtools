# Troubleshooting

## The button does not appear

| Check | Fix |
|---|---|
| Is it the dev server? | The panel is only there in `vite dev` and `next dev`, not in a build, `vite preview` or Vitest |
| Was the dev server restarted after changing the config? | Restart it |
| Was it hidden with "Hide until reload"? | Reload the page |
| Does `http://localhost:<port>/__shadcn-devtools/client.js` show code? | If not, the plugin is not running: check the config |
| Next.js: does your root layout have `<html>` and `<body>` in one file? | The script goes into that file |
| Next.js with the pages router? | Add a `pages/_document` |
| Do you send a Content Security Policy in development? | Allow scripts and connections from the page's own origin |

## The panel says "No shadcn/ui component on this page yet"

It knows a component by its file name and its classes. It is not found if

- the file was renamed: `button.tsx` is known, `my-button.tsx` is not
- the file is in `node_modules`
- the classes were changed so much that they are closer to nothing than to a shadcn/ui style
- it uses the old `default` style or a Tailwind prefix, which are not supported

With Vite, a component is known once the page has loaded it.

## A template changes only part of the page

- **Your own markup** has no style to switch. Only shadcn/ui components change; everything that uses the theme's variables follows in color.
- **Old `new-york` components**, above all `accordion` and `select`, are matched by likeness and may switch in part. Reinstall them with `npx shadcn@latest add <name> --overwrite` for a full match.

## A color does not change

Something sets it after the theme. Look for a fixed color like `bg-blue-500` in your component, or for a variable that is set on an element rather than on `:root` or `.dark`.

## Writing is refused

| Message | Reason and fix |
|---|---|
| "Open the app at localhost to write to its files." | The app is open under another host name. Use `localhost` or the IP address |
| "The dev server does not answer." | It was stopped or is starting again. Start it and try again |
| "Not a style: …" | The page was open since before an update of the package. Reload it |

## Taking a look back left some files alone

The panel names them. They were changed so much since that it is no longer clear which classes were written. Use git for those files.

Deleting `node_modules` also deletes what is needed to take a look back. **Commit before you write a look**, and git can always undo it.

## The app looks different although nothing is chosen

The dev server remembers the last look across restarts. Open the panel and press "Reset everything", the first button at the bottom. If that does not help, stop the dev server, delete the cache, and start again:

```bash
rm -rf node_modules/.cache/shadcn-devtools
```

This also removes the way to take back a look you have written.

## The terminal shows "shadcn-devtools: … is left as it is"

The loader for Next.js could not read that file and gave it out unchanged. Your app is not affected. Please [open an issue](https://github.com/toollyst/shadcn-devtools/issues) with the file and the message.

## Still stuck

[Open an issue](https://github.com/toollyst/shadcn-devtools/issues) with

- your versions of shadcn-devtools, Vite or Next.js, Tailwind CSS and Node.js
- your `components.json`
- the component's file, if one is not restyled as it should be
