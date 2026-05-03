const makeSlug = (text: string) => {
  return text
    .replace(/[^a-zA-Z0-9]/g, ' ')
    .replace(/\s+/g, '-')
    .trim()
    .toLowerCase()
    .replace(/-+$/g, '');
};
export default makeSlug;
