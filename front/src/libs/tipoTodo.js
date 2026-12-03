export const TIPOS_TODO = [
    { value: 'GENERAL', label: 'General' },
    { value: 'BUG', label: 'Bug' },
    { value: 'PROBLEMA', label: 'Problema' },
    { value: 'IMPEDIMENTO', label: 'Impedimento' },
];

export const getTipoTodoLabel = (tipo) => {
    const encontrado = TIPOS_TODO.find((item) => item.value === tipo);
    return encontrado ? encontrado.label : 'General';
};
