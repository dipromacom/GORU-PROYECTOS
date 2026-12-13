export const TIPOS_TODO = [
    { value: 'GENERAL', label: 'General', variant: 'info', textClass: 'text-dark' },
    { value: 'BUG', label: 'Bug', variant: 'danger', textClass: '' },
    { value: 'PROBLEMA', label: 'Problema', variant: 'warning', textClass: 'text-dark' },
    { value: 'IMPEDIMENTO', label: 'Impedimento', variant: 'dark', textClass: '' },
];

export const getTipoTodoLabel = (tipo) => {
    const encontrado = TIPOS_TODO.find((item) => item.value === tipo);
    return encontrado ? encontrado.label : 'General';
};

export const getTipoTodoVariant = (tipo) => {
    const encontrado = TIPOS_TODO.find((item) => item.value === tipo);
    return encontrado ? encontrado.variant : 'info';
};

export const getTipoTodoTextClass = (tipo) => {
    const encontrado = TIPOS_TODO.find((item) => item.value === tipo);
    return encontrado ? encontrado.textClass : 'text-dark';
};
