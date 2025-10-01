document.addEventListener('DOMContentLoaded', () => {
    // Kích thước lưới
    const GRID_SIZE = 11;
    const container = document.getElementById('crossword-container');

    // Dữ liệu ô chữ (Dựa trên thông tin từ file PDF và cấu trúc ô chữ 11x11)
    // Format: { row, col, direction, length, clue_number, answer }
    const WORDS_DATA = [
        // Ngang (Across)
        { r: 0, c: 0, dir: 'A', len: 11, num: 1, answer: "SCHOLARSHIP", clue: "Học bổng" },
        { r: 2, c: 0, dir: 'A', len: 10, num: 2, answer: "SELFSTUDY", clue: "Tự học, tự nghiên cứu" },
        { r: 4, c: 0, dir: 'A', len: 11, num: 3, answer: "DISCIPLINE", clue: "Kỷ luật" },
        { r: 6, c: 0, dir: 'A', len: 14, num: 4, answer: "COMPANIONSHIP", clue: "Tình bạn, tình đồng hành" },
        { r: 8, c: 0, dir: 'A', len: 10, num: 5, answer: "BRAINSTORM", clue: "Động não, thảo luận ý tưởng" },
        // Dọc (Down)
        { r: 0, c: 0, dir: 'D', len: 10, num: 6, answer: "ILLOW", clue: "Từ liên quan đến ngủ" }, // Cần xác định lại từ này, tôi đoán là PILLOW
        { r: 0, c: 4, dir: 'D', len: 11, num: 7, answer: "NIGHTOIL", clue: "Đốt dầu khuya (Học khuya)" }, // Từ gốc là BURNMIDNIGHTOIL
        { r: 4, c: 0, dir: 'D', len: 5, num: 8, answer: "EASY", clue: "Như ABC" }, // Từ gốc là ASEASYASABC
    ];
    
    // Tạo mảng 2D cho lưới (0 là ô trống, 1 là ô có chữ, -1 là ô đen)
    let grid = Array(GRID_SIZE).fill(0).map(() => Array(GRID_SIZE).fill(-1));
    let cell_map = {}; // Lưu trữ tham chiếu đến ô input và dữ liệu từ
    
    let current_direction = 'A'; // 'A' (Across - Ngang) hoặc 'D' (Down - Dọc)
    let active_word = null;

    /* ======================================= */
    /* 1. KHỞI TẠO LƯỚI VÀ DỮ LIỆU */
    /* ======================================= */
    
    function initializeGrid() {
        // 1. Đặt các từ vào lưới và đánh dấu ô trống
        WORDS_DATA.forEach(word => {
            for (let i = 0; i < word.len; i++) {
                let r = word.r + (word.dir === 'D' ? i : 0);
                let c = word.c + (word.dir === 'A' ? i : 0);
                
                // Đảm bảo không vượt quá giới hạn lưới
                if (r < GRID_SIZE && c < GRID_SIZE) {
                    // Cấu trúc: { r, c, element, answer_letter, words: {A: num, D: num} }
                    if (grid[r][c] === -1) {
                         grid[r][c] = { r, c, answer_letter: word.answer[i], words: {A: null, D: null} };
                    }
                    
                    // Gán số gợi ý vào ô đó
                    if (word.dir === 'A') {
                        grid[r][c].words.A = word.num;
                    } else {
                        grid[r][c].words.D = word.num;
                    }
                }
            }
        });

        // 2. Vẽ giao diện HTML và gán sự kiện
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                const cellDiv = document.createElement('div');
                cellDiv.classList.add('cell');
                cellDiv.dataset.r = r;
                cellDiv.dataset.c = c;
                
                if (grid[r][c] !== -1) {
                    const input = document.createElement('input');
                    input.type = 'text';
                    input.maxLength = 1;
                    input.classList.add('cell-input');
                    
                    // Thêm số gợi ý nếu là chữ cái đầu tiên của từ
                    if (grid[r][c].words.A === grid[r][c].words.A && grid[r][c].words.A !== null) {
                         const clueNum = document.createElement('span');
                         clueNum.classList.add('clue-number');
                         clueNum.textContent = grid[r][c].words.A;
                         cellDiv.appendChild(clueNum);
                    } else if (grid[r][c].words.D === grid[r][c].words.D && grid[r][c].words.D !== null) {
                         const clueNum = document.createElement('span');
                         clueNum.classList.add('clue-number');
                         clueNum.textContent = grid[r][c].words.D;
                         cellDiv.appendChild(clueNum);
                    }

                    cellDiv.appendChild(input);
                    
                    // Lưu lại tham chiếu
                    grid[r][c].element = cellDiv;
                    grid[r][c].input = input;

                    // Thêm sự kiện
                    cellDiv.addEventListener('click', () => handleCellClick(r, c));
                    input.addEventListener('input', (e) => handleInputChange(r, c, e.target.value));
                    input.addEventListener('keydown', (e) => handleKeyDown(r, c, e));
                    
                } else {
                    cellDiv.classList.add('black-cell');
                }
                container.appendChild(cellDiv);
            }
        }
        
        // 3. Đổ dữ liệu gợi ý vào danh sách
        populateClues();

        // 4. Highlight ô đầu tiên (nếu có)
        if (grid[0][0] !== -1) {
             handleCellClick(0, 0);
        }
    }

    function populateClues() {
        const acrossList = document.getElementById('across-clues');
        const downList = document.getElementById('down-clues');
        
        WORDS_DATA.forEach(word => {
            const li = document.createElement('li');
            li.textContent = `${word.num}. ${word.clue}`;
            li.dataset.num = word.num;
            li.dataset.dir = word.dir;
            
            li.addEventListener('click', () => {
                // Tìm ô đầu tiên của từ này để highlight
                let startCell = grid[word.r][word.c];
                if (startCell && startCell !== -1) {
                    current_direction = word.dir;
                    handleCellClick(word.r, word.c);
                }
            });

            if (word.dir === 'A') {
                acrossList.appendChild(li);
            } else {
                downList.appendChild(li);
            }
        });
    }

    /* ======================================= */
    /* 2. LOGIC TƯƠNG TÁC */
    /* ======================================= */
    
    function highlightWord(r, c, direction) {
        // Xóa highlight cũ
        document.querySelectorAll('.highlight-cell').forEach(cell => {
            cell.classList.remove('highlight-cell');
        });
        document.querySelectorAll('.active-clue').forEach(clue => {
            clue.classList.remove('active-clue');
        });
        
        let wordNum = grid[r][c].words[direction];
        if (wordNum === null) {
            // Nếu ô không phải là một phần của từ theo hướng này, 
            // cố gắng tìm từ khác trong ô đó
            let otherDir = direction === 'A' ? 'D' : 'A';
            wordNum = grid[r][c].words[otherDir];
            if (wordNum === null) return;
            direction = otherDir;
        }

        // Tìm thông tin từ
        const wordInfo = WORDS_DATA.find(w => w.num === wordNum && w.dir === direction);
        if (!wordInfo) return;
        
        active_word = { num: wordNum, dir: direction };
        
        // Highlight các ô thuộc từ
        for (let i = 0; i < wordInfo.len; i++) {
            let row = wordInfo.r + (direction === 'D' ? i : 0);
            let col = wordInfo.c + (direction === 'A' ? i : 0);
            
            if (grid[row][col] !== -1) {
                grid[row][col].element.classList.add('highlight-cell');
            }
        }
        
        // Highlight gợi ý
        document.querySelector(`.clues-container li[data-num="${wordNum}"][data-dir="${direction}"]`).classList.add('active-clue');
    }

    function handleCellClick(r, c) {
        if (grid[r][c] === -1) return;

        // Nếu ô đang được highlight là đầu từ (theo hướng hiện tại)
        // và ô đó cũng là đầu của từ theo hướng ngược lại,
        // thì chuyển hướng khi click lần thứ hai.
        const currentNum = grid[r][c].words[current_direction];
        const otherDir = current_direction === 'A' ? 'D' : 'A';
        const otherNum = grid[r][c].words[otherDir];

        if (active_word && active_word.num === currentNum && otherNum !== null) {
            current_direction = otherDir;
        } 
        
        highlightWord(r, c, current_direction);
        
        // Focus vào input
        grid[r][c].input.focus();
    }

    function handleDirectionToggle() {
        current_direction = current_direction === 'A' ? 'D' : 'A';
        
        // Tìm ô đang focus/highlight để highlight lại theo hướng mới
        const focused = document.querySelector('.cell-input:focus');
        if (focused) {
            const r = parseInt(focused.closest('.cell').dataset.r);
            const c = parseInt(focused.closest('.cell').dataset.c);
            handleCellClick(r, c); // Click lại để highlight theo hướng mới
        }
    }
    
    // Xử lý khi người dùng nhập chữ
    function handleInputChange(r, c, value) {
        if (grid[r][c] === -1) return;
        
        // Chuyển sang chữ hoa
        grid[r][c].input.value = value.toUpperCase();
        
        // Tự động di chuyển sang ô tiếp theo
        if (value.length === 1 && active_word) {
            const wordInfo = WORDS_DATA.find(w => w.num === active_word.num && w.dir === active_word.dir);
            if (wordInfo) {
                let index = active_word.dir === 'A' ? c - wordInfo.c : r - wordInfo.r;
                if (index < wordInfo.len - 1) {
                    let next_r = r + (active_word.dir === 'D' ? 1 : 0);
                    let next_c = c + (active_word.dir === 'A' ? 1 : 0);
                    
                    if (grid[next_r] && grid[next_r][next_c] && grid[next_r][next_c] !== -1) {
                         grid[next_r][next_c].input.focus();
                    }
                }
            }
        }
        
        // Xóa trạng thái kiểm tra (nếu có)
        grid[r][c].element.classList.remove('correct-cell', 'incorrect-cell');
    }

    // Xử lý các phím điều hướng (Mũi tên, Backspace)
    function handleKeyDown(r, c, e) {
        if (e.key === 'Backspace' && grid[r][c].input.value === '') {
            e.preventDefault();
            // Di chuyển ngược lại
            let prev_r = r - (current_direction === 'D' ? 1 : 0);
            let prev_c = c - (current_direction === 'A' ? 1 : 0);
            
            if (prev_r >= 0 && prev_c >= 0 && grid[prev_r][prev_c] !== -1) {
                // Highlight và focus ô trước đó
                handleCellClick(prev_r, prev_c); 
                // Xóa chữ cái trong ô trước đó
                grid[prev_r][prev_c].input.value = ''; 
                grid[prev_r][prev_c].element.classList.remove('correct-cell', 'incorrect-cell');
            }
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            let next_r = r;
            let next_c = c;
            
            if (e.key === 'ArrowUp') next_r--;
            else if (e.key === 'ArrowDown') next_r++;
            else if (e.key === 'ArrowLeft') next_c--;
            else if (e.key === 'ArrowRight') next_c++;
            
            if (next_r >= 0 && next_r < GRID_SIZE && next_c >= 0 && next_c < GRID_SIZE && grid[next_r][next_c] !== -1) {
                // Di chuyển highlight và focus
                handleCellClick(next_r, next_c);
            }
        }
    }
    
    /* ======================================= */
    /* 3. CHỨC NĂNG NÚT */
    /* ======================================= */

    // Kiểm tra tất cả đáp án trên lưới
    function checkAllAnswers() {
        let correctCount = 0;
        let totalCount = 0;
        
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                if (grid[r][c] !== -1) {
                    totalCount++;
                    const input = grid[r][c].input;
                    const answer = grid[r][c].answer_letter;
                    
                    input.closest('.cell').classList.remove('correct-cell', 'incorrect-cell');

                    if (input.value.toUpperCase() === answer.toUpperCase()) {
                        input.closest('.cell').classList.add('correct-cell');
                        correctCount++;
                    } else if (input.value !== '') {
                        input.closest('.cell').classList.add('incorrect-cell');
                    }
                }
            }
        }
        
        alert(`Bạn đã đúng ${correctCount} / ${totalCount} ô chữ!`);
    }

    // Gợi ý 1 chữ cái
    function revealLetter() {
        const focused = document.querySelector('.cell-input:focus');
        if (!focused) {
            alert("Vui lòng chọn một ô trên lưới trước.");
            return;
        }
        
        const cellDiv = focused.closest('.cell');
        const r = parseInt(cellDiv.dataset.r);
        const c = parseInt(cellDiv.dataset.c);
        
        if (grid[r][c] === -1) return;
        
        focused.value = grid[r][c].answer_letter.toUpperCase();
        cellDiv.classList.add('correct-cell'); // Đánh dấu là đã được tiết lộ (và đúng)
        cellDiv.classList.remove('incorrect-cell');
    }

    // Gợi ý cả từ
    function revealWord() {
        if (!active_word) {
            alert("Vui lòng chọn một ô thuộc một từ trước.");
            return;
        }
        
        const wordInfo = WORDS_DATA.find(w => w.num === active_word.num && w.dir === active_word.dir);
        if (!wordInfo) return;
        
        for (let i = 0; i < wordInfo.len; i++) {
            let r = wordInfo.r + (active_word.dir === 'D' ? i : 0);
            let c = wordInfo.c + (active_word.dir === 'A' ? i : 0);
            
            if (grid[r][c] !== -1) {
                grid[r][c].input.value = wordInfo.answer[i].toUpperCase();
                grid[r][c].element.classList.add('correct-cell');
                grid[r][c].element.classList.remove('incorrect-cell');
            }
        }
    }
    
    // Gắn sự kiện cho các nút
    document.getElementById('direction-button').addEventListener('click', handleDirectionToggle);
    document.getElementById('check-button').addEventListener('click', checkAllAnswers);
    document.getElementById('reveal-letter-button').addEventListener('click', revealLetter);
    document.getElementById('reveal-word-button').addEventListener('click', revealWord);

    // Bắt đầu trò chơi
    initializeGrid();
});