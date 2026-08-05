import { useState, useCallback } from 'react';

export function generateCodeFromName(name: string): string {
  return name
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9\s_-]/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

export function useAutoCode(initialCode = '', initialName = '') {
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState(initialName);
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);

  const handleNameChange = useCallback(
    (newName: string) => {
      setName(newName);
      if (!codeManuallyEdited) {
        setCode(generateCodeFromName(newName));
      }
    },
    [codeManuallyEdited],
  );

  const handleCodeChange = useCallback((newCode: string) => {
    setCode(newCode.toUpperCase().replace(/[^A-Z0-9_]/g, ''));
    setCodeManuallyEdited(true);
  }, []);

  const resetAutoCode = useCallback(
    (newName = '', newCode = '') => {
      setName(newName);
      setCode(newCode || generateCodeFromName(newName));
      setCodeManuallyEdited(!!newCode);
    },
    [],
  );

  return {
    code,
    name,
    setCode: handleCodeChange,
    setName: handleNameChange,
    resetAutoCode,
    codeManuallyEdited,
  };
}